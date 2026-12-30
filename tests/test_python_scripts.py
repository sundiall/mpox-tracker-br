import json
import os
import shutil
import sys
import tempfile
import unittest
from datetime import datetime, timedelta, timezone
from email.utils import parsedate_to_datetime
from pathlib import Path
from unittest import mock

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT / "scripts"))

import agentic_monitor
import check_adaptive_run
import update_data


class TestUpdateDataLogic(unittest.TestCase):
    def test_decode_dsr_matrix_supports_dm1_bitmask_and_dm0_only_responses(self):
        # DM0 + DM1 with bitmask R carrying forward previous column values
        ph_dm1 = [
            {"DM0": [{"A0": 42}]},
            {
                "DM1": [
                    {"C": [2026, 10, 5]},
                    {"R": 1, "C": [11, 7]},
                    {"R": 3, "C": []},
                ]
            },
        ]
        rows_dm1, exp_total = update_data.decode_dsr_matrix(ph_dm1, 3)
        self.assertEqual(exp_total, 42)
        self.assertEqual(rows_dm1, [[2026, 10, 5], [2026, 11, 7], [2026, 11, 0]])

        # Regression: single-level DM0-only queries (e.g., EVOLUCAO == '1') must decode cleanly
        ph_dm0_only = [
            {
                "DM0": [
                    {"S": [{"N": "G0", "T": 1}, {"N": "M0", "T": 4}], "C": ["0", 100]},
                    {"C": ["1", 25]},
                    {"C": ["2", 900]},
                ]
            }
        ]
        rows_dm0, exp_dm0 = update_data.decode_dsr_matrix(ph_dm0_only, 2)
        self.assertEqual(exp_dm0, 0)
        self.assertEqual(rows_dm0, [["0", 100], ["1", 25], ["2", 900]])
        self.assertEqual(update_data.decode_dsr_matrix([], 2), ([], 0))

    def test_update_time_series_and_epidemiology_preserve_conservation_on_synthetic_data(self):
        with tempfile.TemporaryDirectory() as tmp:
            tmp_root = Path(tmp)
            (tmp_root / "scripts").mkdir()
            (tmp_root / "src" / "data").mkdir(parents=True)
            (tmp_root / "public" / "data").mkdir(parents=True)

            (tmp_root / "src" / "data" / "time_series.ts").write_text(
                "export interface Dummy {}\n"
                "export const weeklyByYearData: WeeklyByYearPoint[] = [];\n\n"
                "export const epidemicTimeSeries: EpidemiologicalWeekData[] = [\n"
                '  {"semana": "2026-SE46", "ano": 2026, "semanaNum": 46, "casosNovos": 10, "obitosNovos": 1, "dosesNovas": 65}\n'
                "];\n\n"
                "import { statesData } from './epidemiology';\n"
                "export function getApplicableMilestones() { return []; }\n",
                encoding="utf-8",
            )
            (tmp_root / "src" / "data" / "epidemiology.ts").write_text(
                "export interface StateEpidemiology { uf: string; }\n"
                'export const nationalSummary: NationalSummary = {"totalObitos": 1, "totalProvaveis": 2, "totalSuspeitos": 3};\n\n'
                'export const statesData: StateEpidemiology[] = [{"uf": "XX", "nome": "Test", "regiao": "Sul", "obitos": 1, "casosConfirmados": 10, "casosProvaveis": 0, "casosAno2026": 5, "taxaLetalidade": 10.0, "tendencia": "estavel"}];\n',
                encoding="utf-8",
            )

            synth_pbi = {
                "yearly_cases": {2022: {}, 2023: {}, 2024: {}, 2025: {}, 2026: {46: 12, 47: 8}},
                "yearly_provaveis": {2022: {}, 2023: {}, 2024: {}, 2025: {}, 2026: {46: 2, 47: 1}},
                "yearly_suspeitos": {2022: {}, 2023: {}, 2024: {}, 2025: {}, 2026: {46: 3, 47: 4}},
                "yearly_obitos": {2022: {30: 2}, 2023: {}, 2024: {}, 2025: {}, 2026: {46: 1, 47: 2}},
                "uf_totals": {"XX": 20},
                "uf_2026": {"XX": 20},
                "uf_obitos": {"XX": 5},
                "uf_weekly": {"XX": {"2026-SE46": 12}},
                "uf_weekly_provaveis": {"XX": {"2026-SE46": 2, "2026-SE47": 1}},
                "uf_weekly_suspeitos": {"XX": {"2026-SE46": 3}},
                "uf_weekly_obitos": {"XX": {"2022-SE30": 2, "2026-SE46": 1, "2026-SE47": 2}},
            }
            fake_dm0_death_resp = {
                "results": [{"result": {"data": {"dsr": {"DS": [{"PH": [{"DM0": [{"C": ["1", 5]}]}]}]}}}}]
            }

            with (
                mock.patch.object(update_data, "__file__", str(tmp_root / "scripts" / "update_data.py")),
                mock.patch.object(update_data, "pbi_query", return_value=fake_dm0_death_resp),
            ):
                update_data.update_time_series_files(synth_pbi)
                update_data.update_epidemiology_files(synth_pbi)

            ts_json = json.loads((tmp_root / "public" / "data" / "time_series.json").read_text(encoding="utf-8"))
            series = ts_json["epidemicTimeSeries"]
            se46 = next(pt for pt in series if pt["semana"] == "2026-SE46")
            se47 = next(pt for pt in series if pt["semana"] == "2026-SE47")
            self.assertEqual(se46["casosConfirmados"] + se46["casosProvaveis"], se46["casosNovos"])
            self.assertEqual(se46["dosesNovas"], 0)
            self.assertEqual(se47["obitosNovos"], 2)
            self.assertEqual(sum(pt["obitosNovos"] for pt in series), 5)

            ep_json = json.loads((tmp_root / "public" / "data" / "epidemiology.json").read_text(encoding="utf-8"))
            summary = ep_json["nationalSummary"]
            self.assertEqual(summary["totalObitos"], 5)
            self.assertEqual(summary["totalProvaveis"], 3)
            self.assertEqual(summary["totalSuspeitos"], 7)
            self.assertIsNone(summary["totalDosesDistribuidas"])
            self.assertIsNone(summary["totalDosesAplicadas"])
            self.assertEqual(ep_json["statesData"][0]["casosConfirmados"], 20)
            self.assertEqual(ep_json["statesData"][0]["casosProvaveis"], 3)
            self.assertEqual(ep_json["statesData"][0]["obitos"], 5)
            self.assertEqual(ts_json["ufWeeklyObitos"], {"XX": {"2022-SE30": 2, "2026-SE46": 1, "2026-SE47": 2}})

            # If direct EVOLUCAO query fails, fallback derives from yearly_obitos sum instead of magic literal
            with (
                mock.patch.object(update_data, "__file__", str(tmp_root / "scripts" / "update_data.py")),
                mock.patch.object(update_data, "pbi_query", side_effect=RuntimeError("network down")),
            ):
                update_data.update_epidemiology_files(synth_pbi)
            ep_fallback = json.loads((tmp_root / "public" / "data" / "epidemiology.json").read_text(encoding="utf-8"))
            self.assertEqual(ep_fallback["nationalSummary"]["totalObitos"], 5)


class TestAgenticMonitorLogic(unittest.TestCase):
    def test_temporal_precedence_and_evidence_discard_rules(self):
        with tempfile.TemporaryDirectory() as tmp:
            out_dir = Path(tmp)
            sites_path = out_dir / "vaccination_sites.json"
            sites_path.write_text(
                json.dumps([
                    {
                        "id": "unit-a",
                        "uf": "XX",
                        "municipio": "Cidade A",
                        "nomeUnidade": "Centro Alfa",
                        "statusEstoque": "disponivel",
                        "fonteStatus": "https://official.example.gov/alfa",
                    },
                    {
                        "id": "unit-b",
                        "uf": "XX",
                        "municipio": "Cidade B",
                        "nomeUnidade": "Centro Beta",
                        "statusEstoque": "em_abastecimento",
                        "fonteStatus": "https://official.example.gov/beta",
                    },
                ]),
                encoding="utf-8",
            )

            analise = {
                "alteracoesEstoque": [
                    # Newer item sets unit-a to esgotado with institutional URL
                    {
                        "siteId": "unit-a",
                        "uf": "XX",
                        "unidade": "Centro Alfa",
                        "statusEstoque": "esgotado",
                        "motivo": "Estoque de vacina MVA-BN esgotado na unidade.",
                        "fonte": "https://official.example.gov/esgotado",
                    },
                    # Older item for same siteId must NOT overwrite newer decision
                    {
                        "siteId": "unit-a",
                        "uf": "XX",
                        "unidade": "Centro Alfa",
                        "statusEstoque": "disponivel",
                        "motivo": "Doses disponíveis pela manhã.",
                        "fonte": "https://news.google.com/rss/articles/ignored",
                    },
                    # Clinical care item without vaccine/stock evidence must be discarded
                    {
                        "siteId": "unit-b",
                        "uf": "XX",
                        "unidade": "Centro Beta",
                        "statusEstoque": "disponivel",
                        "motivo": "Hospital referência para atendimento clínico 24h.",
                        "fonte": "https://official.example.gov/clinica",
                    },
                ]
            }

            agentic_monitor.update_sites_and_alerts_from_report(analise, str(out_dir))
            updated = {s["id"]: s for s in json.loads(sites_path.read_text(encoding="utf-8"))}
            self.assertEqual(updated["unit-a"]["statusEstoque"], "esgotado")
            self.assertEqual(updated["unit-a"]["fonteStatus"], "https://official.example.gov/esgotado")
            self.assertEqual(updated["unit-b"]["statusEstoque"], "em_abastecimento")

    def test_update_alerts_deduplicates_unescapes_and_sorts_newest_first(self):
        with tempfile.TemporaryDirectory() as tmp:
            tmp_root = Path(tmp)
            (tmp_root / "scripts").mkdir()
            (tmp_root / "src" / "data").mkdir(parents=True)
            out_dir = tmp_root / "public" / "data"
            out_dir.mkdir(parents=True)

            (out_dir / "alerts.json").write_text(
                json.dumps([
                    {
                        "id": "existing-1",
                        "dataPublicacao": "2026-05-02",
                        "orgaoEmissor": "SES",
                        "ufRelacionada": "XX",
                        "titulo": "Alerta existente",
                        "tipo": "nota_tecnica",
                        "resumo": "Resumo antigo",
                        "linkOficial": "https://example.org/1",
                        "categoria": "Vigilância",
                    }
                ]),
                encoding="utf-8",
            )

            analise = {
                "alertasNoticias": [
                    {
                        "id": "dup-id",
                        "dataPublicacao": "2026-05-03",
                        "titulo": "Alerta Existente",  # Case-insensitive duplicate title
                        "resumo": "Duplicado",
                    },
                    {
                        "id": "new-newer",
                        "dataPublicacao": "2026-05-05",
                        "titulo": "Novo&nbsp;Alerta",
                        "resumo": "Corpo&nbsp;limpo",
                        "tipo": "alerta_urgente",
                        "categoria": "Epidemiologia",
                    },
                    {
                        "id": "new-older",
                        "dataPublicacao": "2026-05-01",
                        "titulo": "Comunicado anterior",
                        "resumo": "Texto anterior",
                    },
                ]
            }

            with mock.patch.object(agentic_monitor, "__file__", str(tmp_root / "scripts" / "agentic_monitor.py")):
                agentic_monitor.update_alerts_from_report(analise, str(out_dir))

            alerts = json.loads((out_dir / "alerts.json").read_text(encoding="utf-8"))
            self.assertEqual([a["id"] for a in alerts], ["new-newer", "existing-1", "new-older"])
            self.assertEqual(alerts[0]["titulo"], "Novo Alerta")
            self.assertEqual(alerts[0]["resumo"], "Corpo limpo")
            ts_text = (tmp_root / "src" / "data" / "alerts.ts").read_text(encoding="utf-8")
            self.assertIn("export const officialAlerts: OfficialAlert[] =", ts_text)

    def test_utc_pubdate_converts_to_brasilia_without_day_drift(self):
        dt1 = parsedate_to_datetime("Thu, 10 Dec 2026 22:44:00 GMT").astimezone(agentic_monitor.BRT_TZ)
        dt2 = parsedate_to_datetime("Fri, 11 Dec 2026 01:30:00 GMT").astimezone(agentic_monitor.BRT_TZ)
        self.assertEqual(dt1.strftime("%Y-%m-%d"), "2026-12-10")
        self.assertEqual(dt2.strftime("%Y-%m-%d"), "2026-12-10")


class TestAdaptiveGatekeeperLogic(unittest.TestCase):
    def test_gatekeeper_respects_mode_and_brasilia_schedule_windows(self):
        with tempfile.TemporaryDirectory() as tmp:
            tmp_root = Path(tmp)
            (tmp_root / "scripts").mkdir()
            (tmp_root / "public" / "data").mkdir(parents=True)
            state_path = tmp_root / "public" / "data" / "monitor_state.json"
            gh_output = tmp_root / "gh_output.txt"
            gh_output.write_text("", encoding="utf-8")

            state_path.write_text(json.dumps({"modo": "CALMA"}), encoding="utf-8")
            brt_tz = timezone(timedelta(hours=-3))

            # Scheduled CALMA run at non-window hour (10h BRT) exits cleanly with should_run=false
            with (
                mock.patch.object(check_adaptive_run, "__file__", str(tmp_root / "scripts" / "check_adaptive_run.py")),
                mock.patch.object(check_adaptive_run, "get_brasilia_time", return_value=datetime(2026, 6, 10, 10, 30, tzinfo=brt_tz)),
                mock.patch.dict(os.environ, {"GITHUB_EVENT_NAME": "schedule", "GITHUB_OUTPUT": str(gh_output)}),
                self.assertRaises(SystemExit) as ctx,
            ):
                check_adaptive_run.main()
            self.assertEqual(ctx.exception.code, 0)
            self.assertIn("should_run=false", gh_output.read_text(encoding="utf-8"))

            # Scheduled CALMA run at window hour (18h BRT) sets should_run=true
            gh_output.write_text("", encoding="utf-8")
            with (
                mock.patch.object(check_adaptive_run, "__file__", str(tmp_root / "scripts" / "check_adaptive_run.py")),
                mock.patch.object(check_adaptive_run, "get_brasilia_time", return_value=datetime(2026, 6, 10, 18, 30, tzinfo=brt_tz)),
                mock.patch.dict(os.environ, {"GITHUB_EVENT_NAME": "schedule", "GITHUB_OUTPUT": str(gh_output)}),
            ):
                check_adaptive_run.main()
            self.assertIn("should_run=true", gh_output.read_text(encoding="utf-8"))


class TestNowcastingWindowLogic(unittest.TestCase):
    def test_bayesian_nowcast_outputs_six_weeks_with_consolidated_tail(self):
        import importlib.util
        if importlib.util.find_spec("pandas") is None:
            self.skipTest("pandas not installed in base CI environment")
        import pandas as pd
        import archive_nowcasting_vintage as anv

        weeks = [
            ("2026-SE45", 2026, 45, "2026-11-08", "consolidado", 300),
            ("2026-SE46", 2026, 46, "2026-11-15", "consolidado", 400),
            ("2026-SE47", 2026, 47, "2026-11-22", "consolidado", 500),
            ("2026-SE48", 2026, 48, "2026-11-29", "consolidado", 350),
            ("2026-SE49", 2026, 49, "2026-12-06", "consolidado", 120),
            ("2026-SE50", 2026, 50, "2026-12-13", "preliminar_em_curso", 0),
        ]
        df_nat = pd.DataFrame([
            {
                "as_of_utc": "2026-12-15T22:06:45Z",
                "as_of_epi_week": "2026-SE50",
                "semana": s,
                "week_start": ws,
                "casos_conf_mas_prov": c,
            }
            for s, _, _, ws, _, c in weeks
        ])
        df_uf = pd.DataFrame([
            {
                "as_of_utc": "2026-12-15T22:06:45Z",
                "uf": "SP",
                "semana": s,
                "ano": y,
                "semana_num": wn,
                "week_start": ws,
                "status_consolidacao": st,
                "casos_confirmados": c,
            }
            for s, y, wn, ws, st, c in weeks
        ])
        df_nc, status_info = anv.compute_bayesian_delay_nowcast(df_nat, df_uf, n_uf_epi_weeks=3, display_weeks=6)
        br = df_nc[df_nc["uf"] == "BR_NACIONAL"].sort_values("semana")
        self.assertEqual(len(br), 6)
        consolidated = br[br["delay_weeks_d"] >= 5]
        self.assertEqual(len(consolidated), 1)
        self.assertTrue((consolidated["nowcast_mediana"] == consolidated["confirmados_observados"]).all())
        comp = status_info["estimated_cumulative_completeness_by_lag_week"]
        self.assertEqual(set(comp.keys()), {"d=0", "d=1", "d=2", "d=3", "d=4", "d=5"})
        self.assertEqual(comp["d=5"], 1.0)
        d0_med = float(br[br["delay_weeks_d"] == 0]["nowcast_mediana"].iloc[0])
        d1_med = float(br[br["delay_weeks_d"] == 1]["nowcast_mediana"].iloc[0])
        self.assertLessEqual(d0_med, d1_med, f"Expected declining d=0 ({d0_med}) <= d=1 ({d1_med})")

    def test_update_propagation_routes_and_current_epi_week_inclusion(self):
        with tempfile.TemporaryDirectory() as tmp:
            tmp_root = Path(tmp)
            (tmp_root / "scripts").mkdir(parents=True)
            (tmp_root / "src" / "data").mkdir(parents=True)
            (tmp_root / "public" / "data").mkdir(parents=True)

            shutil.copy(ROOT / "src" / "data" / "time_series.ts", tmp_root / "src" / "data" / "time_series.ts")
            shutil.copy(ROOT / "public" / "data" / "propagation_routes.json", tmp_root / "public" / "data" / "propagation_routes.json")

            synth_pbi = {
                "yearly_cases": {2022: {}, 2023: {}, 2024: {}, 2025: {}, 2026: {51: 42}},
                "yearly_provaveis": {2022: {}, 2023: {}, 2024: {}, 2025: {}, 2026: {}},
                "yearly_suspeitos": {2022: {}, 2023: {}, 2024: {}, 2025: {}, 2026: {}},
                "yearly_obitos": {2022: {}, 2023: {}, 2024: {}, 2025: {}, 2026: {}},
                "uf_weekly": {"SP": {"2026-SE51": 30}, "RJ": {"2026-SE51": 12}},
                "uf_weekly_provaveis": {},
                "uf_weekly_suspeitos": {},
                "uf_weekly_obitos": {},
            }
            with (
                mock.patch.object(update_data, "__file__", str(tmp_root / "scripts" / "update_data.py")),
                mock.patch.object(update_data, "get_current_epi_week_brt", return_value=(2026, 52)),
            ):
                max_w = update_data.update_time_series_files(synth_pbi)
                update_data.update_propagation_routes_file(synth_pbi, max_w)

            self.assertEqual(max_w, 52)
            ts_json = json.loads((tmp_root / "public" / "data" / "time_series.json").read_text(encoding="utf-8"))
            self.assertEqual(ts_json["epidemicTimeSeries"][-1]["semana"], "2026-SE52")
            self.assertEqual(ts_json["epidemicTimeSeries"][-1]["statusConsolidacao"], "preliminar_em_curso")

            pr = json.loads((tmp_root / "public" / "data" / "propagation_routes.json").read_text(encoding="utf-8"))
            self.assertEqual(pr["metadata"]["latestWeek"], "2026-SE52")
            rebrote = next(w for w in pr["waves"] if w["id"] == "rebrote_2026")
            self.assertEqual(rebrote["end"], "2026-SE52")
            for frame in pr["weekly"]:
                self.assertEqual(frame["total"], sum(frame["byUf"].values()))


if __name__ == "__main__":
    unittest.main()

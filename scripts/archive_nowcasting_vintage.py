"""
Archivador determinista de cortes epidemiológicos (vintages) y Nowcasting Bayesiano conjugado.
Ejecutable tanto en GitHub Actions (24/7 sin GPU) como desde el entorno local (`analysis.local/`).
"""

from __future__ import annotations

import argparse
import hashlib
import json
import subprocess
from datetime import date, datetime, timedelta, timezone
from pathlib import Path
import numpy as np
import pandas as pd

ALL_27_UFS = sorted([
    "AC", "AL", "AM", "AP", "BA", "CE", "DF", "ES", "GO", "MA", "MG", "MS", "MT",
    "PA", "PB", "PE", "PI", "PR", "RJ", "RN", "RO", "RR", "RS", "SC", "SE", "SP", "TO",
])


def run_git(args: list[str], cwd: Path) -> str:
    res = subprocess.run(
        ["git"] + args,
        cwd=str(cwd),
        capture_output=True,
        text=True,
        encoding="utf-8",
        errors="replace",
        check=False,
    )
    if res.returncode != 0:
        raise RuntimeError(f"git {' '.join(args)} failed: {res.stderr.strip()}")
    return res.stdout


def epi_week_from_date(dt: date) -> tuple[int, int, str]:
    for candidate_yr in [dt.year + 1, dt.year, dt.year - 1]:
        jan4 = date(candidate_yr, 1, 4)
        start_sun = jan4 - timedelta(days=(jan4.weekday() + 1) % 7)
        if dt >= start_sun:
            w = (dt - start_sun).days // 7 + 1
            return candidate_yr, w, f"{candidate_yr}-SE{w:02d}"
    raise ValueError(f"Cannot map date {dt}")


def epi_week_to_sunday(year: int, week_num: int) -> date:
    jan4 = date(year, 1, 4)
    start_sun = jan4 - timedelta(days=(jan4.weekday() + 1) % 7)
    return start_sun + timedelta(weeks=week_num - 1)


def sha256_bytes(data: bytes) -> str:
    return hashlib.sha256(data).hexdigest()


def parse_national_vintage(ts_dict: dict, sha: str, commit_iso: str) -> tuple[str, pd.DataFrame]:
    ets = ts_dict.get("epidemicTimeSeries", [])
    rows = []
    for r in ets:
        sem = str(r["semana"])
        ano = int(r["ano"])
        w_num = int(r["semanaNum"])
        tot = int(r.get("casosNovos", 0))
        prov = r.get("casosProvaveis", None)
        conf = r.get("casosConfirmados", None)
        susp = r.get("casosSuspeitos", None)
        rows.append({
            "semana": sem,
            "ano": ano,
            "semana_num": w_num,
            "week_start": epi_week_to_sunday(ano, w_num).isoformat(),
            "casos_conf_mas_prov": tot,
            "casos_confirmados": int(conf) if conf is not None else np.nan,
            "casos_provaveis": int(prov) if prov is not None else np.nan,
            "casos_suspeitos": int(susp) if susp is not None else np.nan,
            "status_consolidacao": str(r.get("statusConsolidacao", "")),
        })
    df = pd.DataFrame(rows).sort_values(["ano", "semana_num"]).reset_index(drop=True)
    canon_payload = json.dumps(
        df[["semana", "casos_conf_mas_prov"]].to_dict(orient="records"),
        sort_keys=True,
    ).encode("utf-8")
    canon_hash = sha256_bytes(canon_payload)
    dt_utc = datetime.fromisoformat(commit_iso.replace(" ", "T")).astimezone(timezone.utc)
    _, _, as_of_epi = epi_week_from_date(dt_utc.date())
    df["as_of_utc"] = dt_utc.strftime("%Y-%m-%dT%H:%M:%SZ")
    df["as_of_date"] = dt_utc.strftime("%Y-%m-%d")
    df["as_of_epi_week"] = as_of_epi
    df["source_main_commit"] = sha[:7]
    return canon_hash, df


def parse_uf_panel_vintage(ts_dict: dict, sha: str, commit_iso: str) -> tuple[str | None, pd.DataFrame | None]:
    uf_all = ts_dict.get("ufWeeklyCases")
    uf_prov = ts_dict.get("ufWeeklyProvaveis")
    uf_susp = ts_dict.get("ufWeeklySuspeitos", {})
    if not isinstance(uf_all, dict) or not isinstance(uf_prov, dict):
        return None, None
    if set(uf_all.keys()) != set(ALL_27_UFS):
        return None, None

    ets = ts_dict.get("epidemicTimeSeries", [])
    for yr_chk in (2022, 2023, 2024, 2025, 2026):
        nat_y_tot = sum(int(r.get("casosNovos", 0)) for r in ets if int(r.get("ano", 0)) == yr_chk)
        nat_y_prov = sum(int(r.get("casosProvaveis", 0) or 0) for r in ets if int(r.get("ano", 0)) == yr_chk)
        uf_y_tot = sum(int(v) for u in uf_all.values() for k, v in u.items() if str(k).startswith(f"{yr_chk}-"))
        uf_y_prov = sum(int(v) for u in uf_prov.values() for k, v in u.items() if str(k).startswith(f"{yr_chk}-"))
        if abs(uf_y_tot - nat_y_tot) > 12 or abs(uf_y_prov - nat_y_prov) > 4:
            return None, None

    dt_utc = datetime.fromisoformat(commit_iso.replace(" ", "T")).astimezone(timezone.utc)
    _, _, as_of_epi = epi_week_from_date(dt_utc.date())
    as_of_utc_str = dt_utc.strftime("%Y-%m-%dT%H:%M:%SZ")
    as_of_date_str = dt_utc.strftime("%Y-%m-%d")

    records = []
    canon_tuples = []
    for uf in ALL_27_UFS:
        w_all = uf_all.get(uf, {})
        w_prv = uf_prov.get(uf, {})
        w_ssp = uf_susp.get(uf, {}) if isinstance(uf_susp, dict) else {}
        for r in ets:
            sem = str(r["semana"])
            ano = int(r["ano"])
            w_num = int(r["semanaNum"])
            tot = int(w_all.get(sem, 0))
            prv = int(w_prv.get(sem, 0))
            ssp = int(w_ssp.get(sem, 0))
            conf = max(0, tot - prv)
            canon_tuples.append((uf, sem, conf, prv, str(r.get("statusConsolidacao", ""))))
            records.append({
                "as_of_utc": as_of_utc_str,
                "as_of_date": as_of_date_str,
                "as_of_epi_week": as_of_epi,
                "source_main_commit": sha[:7],
                "uf": uf,
                "semana": sem,
                "ano": ano,
                "semana_num": w_num,
                "week_start": epi_week_to_sunday(ano, w_num).isoformat(),
                "status_consolidacao": str(r.get("statusConsolidacao", "")),
                "casos_confirmados": conf,
                "casos_provaveis": prv,
                "casos_conf_mas_prov": tot,
                "casos_suspeitos": ssp,
            })

    canon_hash = sha256_bytes(json.dumps(canon_tuples).encode("utf-8"))
    return canon_hash, pd.DataFrame(records)


def compute_bayesian_delay_nowcast(
    df_nat_tri: pd.DataFrame,
    df_uf_latest: pd.DataFrame,
    n_uf_epi_weeks: int,
    max_delay: int = 5,
    display_weeks: int = 6,
    seed: int = 42,
) -> tuple[pd.DataFrame, dict]:
    alpha_prior = np.array([1.2, 10.8, 5.4, 1.4, 0.8, 0.4], dtype=float)
    alpha_post = alpha_prior.copy()

    nat_by_epi = (
        df_nat_tri.sort_values("as_of_utc")
        .groupby(["as_of_epi_week", "semana"], as_index=False)
        .last()
    )
    epi_cuts = sorted(nat_by_epi["as_of_epi_week"].unique())
    observed_transitions = 0
    if len(epi_cuts) >= 2:
        for i in range(1, len(epi_cuts)):
            prev_cut = nat_by_epi[nat_by_epi["as_of_epi_week"] == epi_cuts[i - 1]].set_index("semana")
            curr_cut = nat_by_epi[nat_by_epi["as_of_epi_week"] == epi_cuts[i]].set_index("semana")
            common_weeks = sorted(set(prev_cut.index) & set(curr_cut.index))
            for wk in common_weeks[-6:]:
                w_sun = date.fromisoformat(curr_cut.loc[wk, "week_start"])
                c_yr, c_wn = int(epi_cuts[i].split("-SE")[0]), int(epi_cuts[i].split("-SE")[1])
                cut_sun = epi_week_to_sunday(c_yr, c_wn)
                d_lag = (cut_sun - w_sun).days // 7
                if 1 <= d_lag <= max_delay:
                    inc = max(0.0, float(curr_cut.loc[wk, "casos_conf_mas_prov"] - prev_cut.loc[wk, "casos_conf_mas_prov"]))
                    alpha_post[d_lag] += inc / 15.0
                    observed_transitions += 1

    rng = np.random.default_rng(seed)
    pi_draws = rng.dirichlet(alpha_post, size=8000)
    cum_completeness_draws = np.cumsum(pi_draws, axis=1)

    weeks_sorted = (
        df_uf_latest[["semana", "ano", "semana_num", "week_start", "status_consolidacao"]]
        .drop_duplicates()
        .sort_values(["ano", "semana_num"])
        .tail(max(max_delay + 1, display_weeks))
        .reset_index(drop=True)
    )
    weeks_sorted["delay_d"] = list(range(len(weeks_sorted) - 1, -1, -1))

    target_ufs = ["BR_NACIONAL", "SP", "RJ", "CE", "DF", "MG", "PR", "SC", "GO", "RS", "BA", "PE", "AM"]
    nowcast_rows = []
    for uf in target_ufs:
        if uf == "BR_NACIONAL":
            sub = (
                df_uf_latest.groupby(["semana", "ano", "semana_num"], as_index=False)["casos_confirmados"]
                .sum()
                .sort_values(["ano", "semana_num"])
            )
        else:
            sub = df_uf_latest[df_uf_latest["uf"] == uf].sort_values(["ano", "semana_num"])

        recent_baseline = max(0.5, float(sub["casos_confirmados"].iloc[-6:-2].mean()))
        val_map = dict(zip(sub["semana"], sub["casos_confirmados"]))
        prev_meds: list[float] = []

        for r in weeks_sorted.itertuples():
            obs_n = int(val_map.get(r.semana, 0))
            d_idx = int(r.delay_d)
            d_capped = min(d_idx, max_delay)
            f_draws = np.clip(cum_completeness_draws[:, d_capped], 0.05, 0.9999)
            if d_idx >= max_delay:
                tot_draws = np.full(len(f_draws), float(obs_n))
            elif d_idx == 0:
                nc1 = prev_meds[-1] if len(prev_meds) >= 1 else recent_baseline
                nc2 = prev_meds[-2] if len(prev_meds) >= 2 else nc1
                trend_ratio = min(1.02, max(0.45, nc1 / nc2)) if nc2 > 0 else 0.75
                expected_d0 = max(0.5, nc1 * trend_ratio)
                unobs = rng.poisson(np.maximum(0.5, (expected_d0 - obs_n) * (1.0 - f_draws)) if expected_d0 > obs_n else np.full(len(f_draws), 0.5))
                tot_draws = obs_n + unobs
            else:
                r_prior = 1.5
                unobs = rng.negative_binomial(obs_n + r_prior, f_draws)
                tot_draws = obs_n + unobs

            med_val = float(np.median(tot_draws))
            prev_meds.append(med_val)

            nowcast_rows.append({
                "uf": uf,
                "semana": r.semana,
                "delay_weeks_d": d_idx,
                "status_consolidacao": r.status_consolidacao,
                "confirmados_observados": obs_n,
                "completitud_estimada_media": round(float(f_draws.mean()), 3),
                "nowcast_mediana": round(float(np.median(tot_draws)), 1),
                "nowcast_media": round(float(np.mean(tot_draws)), 1),
                "nowcast_q10": round(float(np.percentile(tot_draws, 10)), 1),
                "nowcast_q25": round(float(np.percentile(tot_draws, 25)), 1),
                "nowcast_q75": round(float(np.percentile(tot_draws, 75)), 1),
                "nowcast_q90": round(float(np.percentile(tot_draws, 90)), 1),
            })

    if n_uf_epi_weeks < 4:
        tier = "Fase 1: Semilla Transicional (Prior Dirichlet + Revisiones Nacionales)"
        ready_for_primary = False
    elif n_uf_epi_weeks < 8:
        tier = "Fase 2: Operativo Pooled (4-7 cortes semanales UF)"
        ready_for_primary = True
    else:
        tier = "Fase 3: Jerárquico Completo (>=8 cortes semanales UF)"
        ready_for_primary = True

    status_info = {
        "latest_uf_vintage_as_of_utc": str(df_uf_latest["as_of_utc"].iloc[0]),
        "uf_weekly_periods_collected": n_uf_epi_weeks,
        "min_periods_for_pooled_nowcast": 4,
        "recommended_periods_for_hierarchical_nowcast": 8,
        "periods_remaining_for_min_operational": max(0, 4 - n_uf_epi_weeks),
        "periods_remaining_for_full_hierarchical": max(0, 8 - n_uf_epi_weeks),
        "maturity_tier": tier,
        "ready_for_primary_timesfm_input": ready_for_primary,
        "dirichlet_alpha_posterior": [round(float(x), 3) for x in alpha_post],
        "estimated_cumulative_completeness_by_lag_week": {
            f"d={d}": round(float(cum_completeness_draws[:, d].mean()), 3) for d in range(max_delay + 1)
        },
        "national_cohort_transitions_used": observed_transitions,
    }
    return pd.DataFrame(nowcast_rows), status_info


def archive_vintages(repo_root: Path, nowcast_dir: Path, ref_expr: str = "3ef1d10^..HEAD") -> dict:
    (nowcast_dir / "vintages" / "national").mkdir(parents=True, exist_ok=True)
    (nowcast_dir / "vintages" / "uf_panel").mkdir(parents=True, exist_ok=True)
    (nowcast_dir / "triangles").mkdir(parents=True, exist_ok=True)

    log_lines = run_git(
        ["log", "--reverse", "--format=%H|%ai|%s", ref_expr, "--", "public/data/time_series.json"],
        cwd=repo_root,
    ).strip().splitlines()

    seen_nat_hashes: set[str] = set()
    seen_uf_hashes: set[str] = set()
    nat_dfs: list[pd.DataFrame] = []
    uf_dfs: list[pd.DataFrame] = []
    index_records: list[dict] = []

    for line in log_lines:
        sha, commit_iso, _ = line.split("|", 2)
        raw_str = run_git(["show", f"{sha}:public/data/time_series.json"], cwd=repo_root)
        blob_sha256 = sha256_bytes(raw_str.encode("utf-8"))
        ts_dict = json.loads(raw_str)

        nat_hash, df_nat = parse_national_vintage(ts_dict, sha, commit_iso)
        if nat_hash not in seen_nat_hashes:
            seen_nat_hashes.add(nat_hash)
            as_of_tag = df_nat["as_of_utc"].iloc[0].replace(":", "").replace("-", "")
            fname = f"vintage_nat_{as_of_tag}_{sha[:7]}.csv"
            df_nat.to_csv(nowcast_dir / "vintages" / "national" / fname, index=False)
            nat_dfs.append(df_nat[df_nat["ano"] == 2026].copy())

        uf_hash, df_uf = parse_uf_panel_vintage(ts_dict, sha, commit_iso)
        if uf_hash is not None and uf_hash not in seen_uf_hashes:
            seen_uf_hashes.add(uf_hash)
            as_of_tag = df_uf["as_of_utc"].iloc[0].replace(":", "").replace("-", "")
            vintage_id = f"uf_vintage_{df_uf['as_of_date'].iloc[0]}_{sha[:7]}"
            fname_uf = f"vintage_uf_{as_of_tag}_{sha[:7]}.csv"
            df_uf.to_csv(nowcast_dir / "vintages" / "uf_panel" / fname_uf, index=False)
            uf_dfs.append(df_uf[df_uf["ano"] == 2026].copy())

            cons_weeks = df_uf[df_uf["status_consolidacao"] == "consolidado"]["semana"].unique()
            max_cons = sorted(cons_weeks)[-1] if len(cons_weeks) else ""
            index_records.append({
                "vintage_id": vintage_id,
                "file": f"vintages/uf_panel/{fname_uf}",
                "as_of_utc": df_uf["as_of_utc"].iloc[0],
                "as_of_date": df_uf["as_of_date"].iloc[0],
                "as_of_epi_week": df_uf["as_of_epi_week"].iloc[0],
                "source_main_commit": sha,
                "time_series_blob_sha256": blob_sha256,
                "canonical_panel_sha256": uf_hash,
                "total_confirmados_27ufs": int(df_uf["casos_confirmados"].sum()),
                "total_provaveis_27ufs": int(df_uf["casos_provaveis"].sum()),
                "max_consolidated_week": max_cons,
            })

    df_nat_tri = pd.concat(nat_dfs, ignore_index=True)
    df_nat_tri["delay_days"] = (
        pd.to_datetime(df_nat_tri["as_of_date"]) - pd.to_datetime(df_nat_tri["week_start"])
    ).dt.days
    df_nat_tri["delay_weeks"] = (df_nat_tri["delay_days"] // 7).clip(lower=0)
    df_nat_tri.to_csv(nowcast_dir / "triangles" / "national_reporting_triangle.csv", index=False)

    df_uf_tri = pd.concat(uf_dfs, ignore_index=True)
    df_uf_tri["delay_days"] = (
        pd.to_datetime(df_uf_tri["as_of_date"]) - pd.to_datetime(df_uf_tri["week_start"])
    ).dt.days
    df_uf_tri["delay_weeks"] = (df_uf_tri["delay_days"] // 7).clip(lower=0)
    df_uf_tri.to_csv(nowcast_dir / "triangles" / "uf_reporting_triangle.csv", index=False)

    latest_rec = index_records[-1]
    df_uf_latest_full = pd.read_csv(nowcast_dir / latest_rec["file"])
    n_uf_epi_weeks = int(df_uf_tri["as_of_epi_week"].nunique())

    df_nowcast, status_info = compute_bayesian_delay_nowcast(
        df_nat_tri=df_nat_tri,
        df_uf_latest=df_uf_latest_full,
        n_uf_epi_weeks=n_uf_epi_weeks,
    )
    df_nowcast.to_csv(nowcast_dir / "triangles" / "bayesian_nowcast_latest.csv", index=False)

    # Nota determinista: sin timestamp volátil para no ensuciar git diff cuando no hay datos nuevos
    (nowcast_dir / "nowcasting_status.json").write_text(
        json.dumps(status_info, indent=2, ensure_ascii=False), encoding="utf-8"
    )
    vintages_index = {
        "schema_version": "1.1.0",
        "national_distinct_vintages": len(nat_dfs),
        "uf_panel_distinct_vintages": len(index_records),
        "uf_distinct_epi_weeks": n_uf_epi_weeks,
        "latest_uf_vintage": latest_rec,
        "uf_vintages": index_records,
    }
    (nowcast_dir / "vintages_index.json").write_text(
        json.dumps(vintages_index, indent=2, ensure_ascii=False), encoding="utf-8"
    )
    return {
        "latest_uf_vintage": latest_rec,
        "nowcasting_status": status_info,
        "national_vintages_count": len(nat_dfs),
    }


def main() -> None:
    parser = argparse.ArgumentParser(description="Archiva cortes epidemiológicos hacia nowcasting-vintages")
    parser.add_argument("--repo-root", type=Path, default=Path("."))
    parser.add_argument("--nowcast-dir", type=Path, required=True)
    args = parser.parse_args()
    res = archive_vintages(args.repo_root.resolve(), args.nowcast_dir.resolve())
    print(json.dumps(res, indent=2, ensure_ascii=False))


if __name__ == "__main__":
    main()

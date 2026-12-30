"""
Pipeline de Atualização Automatizada de Dados — MPOX Brasil
Coleta dados públicos de RSS e informes epidemiológicos do Ministério da Saúde e Fiocruz.
Pode ser executado localmente ou via GitHub Actions / Google Cloud Run Jobs.
"""

import urllib.request
import xml.etree.ElementTree as ET
import json
import os
import re
from datetime import datetime, timezone, timedelta

# Feeds Oficiais de Monitoramento
FEEDS = [
    {
        "nome": "Ministério da Saúde - Notícias Oficiais",
        "url": "https://www.gov.br/saude/pt-br/assuntos/noticias/RSS",
        "orgao": "Ministério da Saúde"
    },
    {
        "nome": "Agência Fiocruz de Notícias",
        "url": "https://agencia.fiocruz.br/rss.xml",
        "orgao": "Fiocruz"
    }
]

KEYWORDS = ["mpox", "varíola dos macacos", "mva-bn", "jynneos", "tecovirimat", "dathi", "svsa", "vacina"]

PBI_URL = "https://wabi-brazil-south-b-primary-api.analysis.windows.net/public/reports/querydata?synchronous=true"
PBI_HEADERS = {
    "Content-Type": "application/json;charset=UTF-8",
    "X-PowerBI-ResourceKey": "a55f888e-605d-450d-8570-f9c93f2cd3fb",
    "User-Agent": "MpoxBrasilDataBot/1.0"
}

def fetch_rss_items():
    print("📡 Iniciando varredura nos feeds RSS oficiais...")
    coletados = []

    for feed in FEEDS:
        try:
            req = urllib.request.Request(
                feed["url"],
                headers={"User-Agent": "MpoxBrasilDataBot/1.0 (+https://github.com/franc/mpox_br)"}
            )
            with urllib.request.urlopen(req, timeout=15) as response:
                content = response.read()
                root = ET.fromstring(content)

                # Busca items no canal RSS padrão
                for item in root.findall(".//item"):
                    title = item.findtext("title") or ""
                    link = item.findtext("link") or ""
                    pub_date = item.findtext("pubDate") or ""
                    description = item.findtext("description") or ""

                    # Limpar tags HTML da descrição
                    clean_desc = re.sub(r'<[^>]+>', '', description).strip()

                    # Verificar se contém palavras-chave sobre mpox
                    texto_completo = f"{title} {clean_desc}".lower()
                    if any(kw in texto_completo for kw in KEYWORDS):
                        # Detectar UF mencionada no texto
                        ufs_detectadas = []
                        ufs_siglas = ["SP", "RJ", "MG", "BA", "DF", "CE", "PR", "RS", "GO", "PE"]
                        for uf in ufs_siglas:
                            if re.search(r'\b' + uf + r'\b', title + " " + clean_desc):
                                ufs_detectadas.append(uf)

                        uf_relacionada = ufs_detectadas[0] if ufs_detectadas else "Nacional"

                        coletados.append({
                            "id": f"rss-{len(coletados) + 1}",
                            "dataPublicacao": datetime.now().strftime("%Y-%m-%d"),
                            "orgaoEmissor": feed["orgao"],
                            "ufRelacionada": uf_relacionada,
                            "titulo": title.strip(),
                            "tipo": "disponibilidade_vacina" if "vacina" in texto_completo else "nota_tecnica",
                            "resumo": clean_desc[:280] + ("..." if len(clean_desc) > 280 else ""),
                            "linkOficial": link.strip(),
                            "categoria": "Imunização" if "vacina" in texto_completo else "Vigilância"
                        })

        except Exception as e:
            print(f"⚠️ Erro ao consultar {feed['nome']}: {e}")

    print(f"✅ {len(coletados)} notícias/alertas filtrados sobre mpox encontrados.")
    return coletados

def pbi_query(query_payload):
    req = urllib.request.Request(
        PBI_URL,
        data=json.dumps(query_payload).encode("utf-8"),
        headers=PBI_HEADERS,
        method="POST"
    )
    with urllib.request.urlopen(req, timeout=25) as resp:
        return json.loads(resp.read().decode("utf-8"))

def decode_dsr_matrix(ph, num_cols):
    if not ph:
        return [], 0
    dm0 = ph[0].get("DM0", [])
    exp_total = dm0[0].get("A0", 0) if dm0 else 0
    # Consultas de agrupamento simples (ex. Top/EVOLUCAO) retornam linhas em PH[0]["DM0"] sem PH[1]["DM1"]
    rows_source = ph[1].get("DM1", []) if len(ph) > 1 else [item for item in dm0 if "C" in item or "R" in item]

    prev_row = [None] * num_cols
    decoded_rows = []

    for item in rows_source:
        c = list(item.get("C", []))
        r = item.get("R", 0)
        c_idx = 0
        current_row = [None] * num_cols
        for col in range(num_cols):
            if (r & (1 << col)) != 0:
                current_row[col] = prev_row[col]
            else:
                if c_idx < len(c):
                    current_row[col] = c[c_idx]
                    c_idx += 1
                else:
                    current_row[col] = 0
        prev_row = current_row
        decoded_rows.append(current_row)

    return decoded_rows, exp_total

def fetch_powerbi_data():
    """
    Coleta direta do modelo semântico do PowerBI oficial do Ministério da Saúde.
    Executa queries particionadas por ano e por UF para evitar o truncamento de 1000 registros,
    decodificando com precisão a matriz bitmask DSR.
    """
    print("📊 [PowerBI] Consultando modelo semântico oficial do Ministério da Saúde...")
    years = [2022, 2023, 2024, 2025, 2026]
    yearly_cases = {}
    raw_responses = {}

    for y in years:
        payload = {
            "version": "1.0.0",
            "queries": [
                {
                    "Query": {
                        "Commands": [
                            {
                                "SemanticQueryDataShapeCommand": {
                                    "Query": {
                                        "Version": 2,
                                        "From": [
                                            {"Name": "m", "Entity": "MPX_TRATADO", "Type": 0},
                                            {"Name": "n", "Entity": "NU_ANO", "Type": 0},
                                            {"Name": "m1", "Entity": "medidas", "Type": 0},
                                            {"Name": "c", "Entity": "CLASSI_FIN_AJ", "Type": 0}
                                        ],
                                        "Select": [
                                            {"Column": {"Expression": {"SourceRef": {"Source": "n"}}, "Property": "NU_ANO"}, "Name": "NU_ANO.NU_ANO"},
                                            {"Column": {"Expression": {"SourceRef": {"Source": "m"}}, "Property": "SEMANA"}, "Name": "MPX_TRATADO.SEMANA"},
                                            {"Measure": {"Expression": {"SourceRef": {"Source": "m1"}}, "Property": "contagem_casos"}, "Name": "medidas.contagem_casos"}
                                        ],
                                        "Where": [
                                            {
                                                "Condition": {
                                                    "In": {
                                                        "Expressions": [{"Column": {"Expression": {"SourceRef": {"Source": "c"}}, "Property": "Nome_CLASSI_FIN"}}],
                                                        "Values": [[{"Literal": {"Value": "'Confirmado'"}}], [{"Literal": {"Value": "'Provável'"}}]]
                                                    }
                                                }
                                            },
                                            {
                                                "Condition": {
                                                    "In": {
                                                        "Expressions": [{"Column": {"Expression": {"SourceRef": {"Source": "n"}}, "Property": "NU_ANO"}}],
                                                        "Values": [[{"Literal": {"Value": f"{y}L"}}]]
                                                    }
                                                }
                                            }
                                        ]
                                    },
                                    "Binding": {"Primary": {"Groupings": [{"Projections": [0, 1, 2]}]}},
                                    "DataReduction": {"DataVolume": 3, "Primary": {"Window": {"Count": 1000}}},
                                    "Version": 1
                                }
                            }
                        ]
                    },
                    "QueryId": "",
                    "ApplicationContext": {"DatasetId": "1d744527-9e78-40da-8f36-00b834b82ab1", "Sources": [{"ReportId": "88811e30-9253-4cf3-8948-5cd953af4325"}]}
                }
            ],
            "cancelQueries": [],
            "modelId": 6220395
        }
        try:
            res = pbi_query(payload)
            raw_responses[f"year_{y}"] = res
            ph = res["results"][0]["result"]["data"]["dsr"]["DS"][0]["PH"]
            rows, exp = decode_dsr_matrix(ph, 3)
            weeks_dict = {w: 0 for w in range(1, 54)}
            for r in rows:
                w = r[1]
                cnt = r[2]
                if isinstance(w, int) and 1 <= w <= 53 and isinstance(cnt, (int, float)):
                    weeks_dict[w] = int(cnt)
            yearly_cases[y] = weeks_dict
            print(f"  ✅ [PowerBI] Ano {y}: {exp} casos oficiais confirmados/prováveis decodificados.")
        except Exception as e:
            print(f"  ⚠️ [PowerBI] Falha ao coletar ano {y}: {e}")

    # UFs Totais
    uf_totals = {}
    try:
        uf_payload = {
            "version": "1.0.0",
            "queries": [
                {
                    "Query": {
                        "Commands": [
                            {
                                "SemanticQueryDataShapeCommand": {
                                    "Query": {
                                        "Version": 2,
                                        "From": [
                                            {"Name": "i", "Entity": "IBGE", "Type": 0},
                                            {"Name": "m", "Entity": "medidas", "Type": 0},
                                            {"Name": "c", "Entity": "CLASSI_FIN_AJ", "Type": 0}
                                        ],
                                        "Select": [
                                            {"Column": {"Expression": {"SourceRef": {"Source": "i"}}, "Property": "UF_SIGLA"}, "Name": "IBGE.UF_SIGLA"},
                                            {"Measure": {"Expression": {"SourceRef": {"Source": "m"}}, "Property": "contagem_casos"}, "Name": "medidas.contagem_casos"}
                                        ],
                                        "Where": [
                                            {
                                                "Condition": {
                                                    "In": {
                                                        "Expressions": [{"Column": {"Expression": {"SourceRef": {"Source": "c"}}, "Property": "Nome_CLASSI_FIN"}}],
                                                        "Values": [[{"Literal": {"Value": "'Confirmado'"}}], [{"Literal": {"Value": "'Provável'"}}]]
                                                    }
                                                }
                                            }
                                        ]
                                    },
                                    "Binding": {"Primary": {"Groupings": [{"Projections": [0, 1]}]}},
                                    "DataReduction": {"DataVolume": 3, "Primary": {"Window": {"Count": 100}}},
                                    "Version": 1
                                }
                            }
                        ]
                    },
                    "QueryId": "",
                    "ApplicationContext": {"DatasetId": "1d744527-9e78-40da-8f36-00b834b82ab1", "Sources": [{"ReportId": "88811e30-9253-4cf3-8948-5cd953af4325"}]}
                }
            ],
            "cancelQueries": [],
            "modelId": 6220395
        }
        uf_res = pbi_query(uf_payload)
        raw_responses["uf_totals"] = uf_res
        uf_ph = uf_res["results"][0]["result"]["data"]["dsr"]["DS"][0]["PH"]
        uf_rows, total_uf_cases = decode_dsr_matrix(uf_ph, 2)
        for r in uf_rows:
            uf, cnt = r[0], r[1]
            if isinstance(uf, str) and len(uf) == 2 and isinstance(cnt, (int, float)):
                uf_totals[uf] = int(cnt)
        print(f"  ✅ [PowerBI] Distribuição por UF total: {len(uf_totals)} UFs consolidadas.")
    except Exception as e:
        print(f"  ⚠️ [PowerBI] Falha ao coletar totais por UF: {e}")

    # UFs Ano 2026
    uf_2026 = {}
    try:
        uf_2026_payload = {
            "version": "1.0.0",
            "queries": [
                {
                    "Query": {
                        "Commands": [
                            {
                                "SemanticQueryDataShapeCommand": {
                                    "Query": {
                                        "Version": 2,
                                        "From": [
                                            {"Name": "i", "Entity": "IBGE", "Type": 0},
                                            {"Name": "n", "Entity": "NU_ANO", "Type": 0},
                                            {"Name": "m", "Entity": "medidas", "Type": 0},
                                            {"Name": "c", "Entity": "CLASSI_FIN_AJ", "Type": 0}
                                        ],
                                        "Select": [
                                            {"Column": {"Expression": {"SourceRef": {"Source": "i"}}, "Property": "UF_SIGLA"}, "Name": "IBGE.UF_SIGLA"},
                                            {"Measure": {"Expression": {"SourceRef": {"Source": "m"}}, "Property": "contagem_casos"}, "Name": "medidas.contagem_casos"}
                                        ],
                                        "Where": [
                                            {
                                                "Condition": {
                                                    "In": {
                                                        "Expressions": [{"Column": {"Expression": {"SourceRef": {"Source": "c"}}, "Property": "Nome_CLASSI_FIN"}}],
                                                        "Values": [[{"Literal": {"Value": "'Confirmado'"}}], [{"Literal": {"Value": "'Provável'"}}]]
                                                    }
                                                }
                                            },
                                            {
                                                "Condition": {
                                                    "In": {
                                                        "Expressions": [{"Column": {"Expression": {"SourceRef": {"Source": "n"}}, "Property": "NU_ANO"}}],
                                                        "Values": [[{"Literal": {"Value": "2026L"}}]]
                                                    }
                                                }
                                            }
                                        ]
                                    },
                                    "Binding": {"Primary": {"Groupings": [{"Projections": [0, 1]}]}},
                                    "DataReduction": {"DataVolume": 3, "Primary": {"Window": {"Count": 100}}},
                                    "Version": 1
                                }
                            }
                        ]
                    },
                    "QueryId": "",
                    "ApplicationContext": {"DatasetId": "1d744527-9e78-40da-8f36-00b834b82ab1", "Sources": [{"ReportId": "88811e30-9253-4cf3-8948-5cd953af4325"}]}
                }
            ],
            "cancelQueries": [],
            "modelId": 6220395
        }
        uf_2026_res = pbi_query(uf_2026_payload)
        raw_responses["uf_2026"] = uf_2026_res
        uf_2026_ph = uf_2026_res["results"][0]["result"]["data"]["dsr"]["DS"][0]["PH"]
        uf_2026_rows, _ = decode_dsr_matrix(uf_2026_ph, 2)
        for r in uf_2026_rows:
            uf, cnt = r[0], r[1]
            if isinstance(uf, str) and len(uf) == 2 and isinstance(cnt, (int, float)):
                uf_2026[uf] = int(cnt)
        print(f"  ✅ [PowerBI] Distribuição por UF ano 2026: {len(uf_2026)} UFs com casos.")
    except Exception as e:
        print(f"  ⚠️ [PowerBI] Falha ao coletar UFs ano 2026: {e}")

    # Série semanal por UF (2022 a 2026 em lote por UF: Confirmado+Provável e Provável isolado)
    uf_weekly = {}
    uf_weekly_provaveis = {}
    uf_weekly_suspeitos = {}
    yearly_provaveis = {}
    yearly_suspeitos = {}
    yearly_obitos = {}
    target_ufs = sorted(uf_totals.keys()) if uf_totals else [
        "AC", "AL", "AM", "AP", "BA", "CE", "DF", "ES", "GO", "MA", "MG", "MS", "MT",
        "PA", "PB", "PE", "PI", "PR", "RJ", "RN", "RO", "RR", "RS", "SC", "SE", "SP", "TO"
    ]

    def _build_weekly_query(classi_values, year, uf=None, extra_where=None):
        where_clauses = [
            {"Condition": {"In": {"Expressions": [{"Column": {"Expression": {"SourceRef": {"Source": "c"}}, "Property": "Nome_CLASSI_FIN"}}], "Values": classi_values}}},
            {"Condition": {"In": {"Expressions": [{"Column": {"Expression": {"SourceRef": {"Source": "n"}}, "Property": "NU_ANO"}}], "Values": [[{"Literal": {"Value": f"{year}L"}}]]}}},
        ]
        if extra_where:
            where_clauses.extend(extra_where)
        from_tables = [
            {"Name": "m", "Entity": "MPX_TRATADO", "Type": 0},
            {"Name": "n", "Entity": "NU_ANO", "Type": 0},
            {"Name": "m1", "Entity": "medidas", "Type": 0},
            {"Name": "c", "Entity": "CLASSI_FIN_AJ", "Type": 0}
        ]
        if uf:
            from_tables.insert(0, {"Name": "i", "Entity": "IBGE", "Type": 0})
            where_clauses.append({"Condition": {"In": {"Expressions": [{"Column": {"Expression": {"SourceRef": {"Source": "i"}}, "Property": "UF_SIGLA"}}], "Values": [[{"Literal": {"Value": f"'{uf}'"}}]]}}})
        return {
            "Query": {
                "Commands": [{
                    "SemanticQueryDataShapeCommand": {
                        "Query": {
                            "Version": 2,
                            "From": from_tables,
                            "Select": [
                                {"Column": {"Expression": {"SourceRef": {"Source": "n"}}, "Property": "NU_ANO"}, "Name": "NU_ANO.NU_ANO"},
                                {"Column": {"Expression": {"SourceRef": {"Source": "m"}}, "Property": "SEMANA"}, "Name": "MPX_TRATADO.SEMANA"},
                                {"Measure": {"Expression": {"SourceRef": {"Source": "m1"}}, "Property": "contagem_casos"}, "Name": "medidas.contagem_casos"}
                            ],
                            "Where": where_clauses
                        },
                        "Binding": {"Primary": {"Groupings": [{"Projections": [0, 1, 2]}]}},
                        "DataReduction": {"DataVolume": 3, "Primary": {"Window": {"Count": 1000}}},
                        "Version": 1
                    }
                }]
            },
            "QueryId": f"{uf or 'BR'}_{year}",
            "ApplicationContext": {"DatasetId": "1d744527-9e78-40da-8f36-00b834b82ab1", "Sources": [{"ReportId": "88811e30-9253-4cf3-8948-5cd953af4325"}]}
        }

    # Coleta nacional de Prováveis por ano/semana (lendo o ano real r[0] de cada linha DSR)
    try:
        prov_queries = [_build_weekly_query([[{"Literal": {"Value": "'Provável'"}}]], y) for y in years]
        prov_res = pbi_query({"version": "1.0.0", "queries": prov_queries, "cancelQueries": [], "modelId": 6220395})
        yearly_provaveis = {y: {w: 0 for w in range(1, 54)} for y in years}
        for res_item in prov_res.get("results", []):
            ph = res_item["result"]["data"]["dsr"]["DS"][0]["PH"]
            rows, _ = decode_dsr_matrix(ph, 3)
            for r in rows:
                yr, w, cnt = r[0], r[1], r[2]
                if isinstance(yr, int) and yr in yearly_provaveis and isinstance(w, int) and 1 <= w <= 53 and isinstance(cnt, (int, float)):
                    yearly_provaveis[yr][w] = int(cnt)
        print("  ✅ [PowerBI] Série semanal nacional de casos Prováveis decodificada.")
    except Exception as e:
        print(f"  ⚠️ [PowerBI] Falha ao coletar Prováveis nacionais: {e}")

    # Coleta nacional de Suspeitos por ano/semana (em investigação aguardando laudo PCR)
    try:
        susp_queries = [_build_weekly_query([[{"Literal": {"Value": "'Suspeito'"}}]], y) for y in years]
        susp_res = pbi_query({"version": "1.0.0", "queries": susp_queries, "cancelQueries": [], "modelId": 6220395})
        yearly_suspeitos = {y: {w: 0 for w in range(1, 54)} for y in years}
        for res_item in susp_res.get("results", []):
            ph = res_item["result"]["data"]["dsr"]["DS"][0]["PH"]
            rows, _ = decode_dsr_matrix(ph, 3)
            for r in rows:
                yr, w, cnt = r[0], r[1], r[2]
                if isinstance(yr, int) and yr in yearly_suspeitos and isinstance(w, int) and 1 <= w <= 53 and isinstance(cnt, (int, float)):
                    yearly_suspeitos[yr][w] = int(cnt)
        print("  ✅ [PowerBI] Série semanal nacional de casos Suspeitos decodificada.")
    except Exception as e:
        print(f"  ⚠️ [PowerBI] Falha ao coletar Suspeitos nacionais: {e}")

    # Coleta nacional e por UF de Óbitos confirmados (EVOLUCAO == '1')
    ob_where = [{"Condition": {"In": {"Expressions": [{"Column": {"Expression": {"SourceRef": {"Source": "m"}}, "Property": "EVOLUCAO"}}], "Values": [[{"Literal": {"Value": "'1'"}}]]}}}]
    try:
        ob_queries = [_build_weekly_query([[{"Literal": {"Value": "'Confirmado'"}}]], y, extra_where=ob_where) for y in years]
        ob_res = pbi_query({"version": "1.0.0", "queries": ob_queries, "cancelQueries": [], "modelId": 6220395})
        yearly_obitos = {y: {w: 0 for w in range(1, 54)} for y in years}
        for res_item in ob_res.get("results", []):
            ph = res_item["result"]["data"]["dsr"]["DS"][0]["PH"]
            rows, _ = decode_dsr_matrix(ph, 3)
            for r in rows:
                yr, w, cnt = r[0], r[1], r[2]
                if isinstance(yr, int) and yr in yearly_obitos and isinstance(w, int) and 1 <= w <= 53 and isinstance(cnt, (int, float)):
                    yearly_obitos[yr][w] = int(cnt)
        print("  ✅ [PowerBI] Série semanal nacional de Óbitos confirmados decodificada.")
    except Exception as e:
        print(f"  ⚠️ [PowerBI] Falha ao coletar Óbitos nacionais: {e}")

    uf_obitos = {}
    uf_weekly_obitos = {}
    try:
        uf_ob_payload = {
            "version": "1.0.0",
            "queries": [{
                "Query": {"Commands": [{"SemanticQueryDataShapeCommand": {
                    "Query": {
                        "Version": 2,
                        "From": [{"Name": "i", "Entity": "IBGE", "Type": 0}, {"Name": "m", "Entity": "MPX_TRATADO", "Type": 0}, {"Name": "m1", "Entity": "medidas", "Type": 0}, {"Name": "c", "Entity": "CLASSI_FIN_AJ", "Type": 0}],
                        "Select": [{"Column": {"Expression": {"SourceRef": {"Source": "i"}}, "Property": "UF_SIGLA"}, "Name": "IBGE.UF_SIGLA"}, {"Measure": {"Expression": {"SourceRef": {"Source": "m1"}}, "Property": "contagem_casos"}, "Name": "medidas.contagem_casos"}],
                        "Where": [{"Condition": {"In": {"Expressions": [{"Column": {"Expression": {"SourceRef": {"Source": "c"}}, "Property": "Nome_CLASSI_FIN"}}], "Values": [[{"Literal": {"Value": "'Confirmado'"}}]]}}}, ob_where[0]]
                    },
                    "Binding": {"Primary": {"Groupings": [{"Projections": [0, 1]}]}},
                    "DataReduction": {"DataVolume": 3, "Primary": {"Window": {"Count": 100}}},
                    "Version": 1
                }}]},
                "QueryId": "UF_OBITOS",
                "ApplicationContext": {"DatasetId": "1d744527-9e78-40da-8f36-00b834b82ab1", "Sources": [{"ReportId": "88811e30-9253-4cf3-8948-5cd953af4325"}]}
            }],
            "modelId": 6220395
        }
        uf_ob_res = pbi_query(uf_ob_payload)
        uf_ob_rows, _ = decode_dsr_matrix(uf_ob_res["results"][0]["result"]["data"]["dsr"]["DS"][0]["PH"], 2)
        for r in uf_ob_rows:
            if isinstance(r[0], str) and len(r[0]) == 2 and isinstance(r[1], (int, float)):
                uf_obitos[r[0]] = int(r[1])
        print(f"  ✅ [PowerBI] Distribuição de óbitos por UF coletada ({sum(uf_obitos.values())} óbitos).")
    except Exception as e:
        print(f"  ⚠️ [PowerBI] Falha ao coletar óbitos por UF: {e}")

    def _decode_uf_series(res_obj):
        out_map = {}
        for res_item in res_obj.get("results", []):
            ph = res_item["result"]["data"]["dsr"]["DS"][0]["PH"]
            rows, _ = decode_dsr_matrix(ph, 3)
            for r in rows:
                yr, w, cnt = r[0], r[1], r[2]
                if isinstance(yr, int) and yr in years and isinstance(w, int) and 1 <= w <= 53 and isinstance(cnt, (int, float)) and int(cnt) > 0:
                    out_map[f"{yr}-SE{w:02d}"] = int(cnt)
        return dict(sorted(out_map.items()))

    def _fetch_one_uf(uf):
        q_all = [_build_weekly_query([[{"Literal": {"Value": "'Confirmado'"}}], [{"Literal": {"Value": "'Provável'"}}]], y, uf) for y in years]
        q_prov = [_build_weekly_query([[{"Literal": {"Value": "'Provável'"}}]], y, uf) for y in years]
        q_susp = [_build_weekly_query([[{"Literal": {"Value": "'Suspeito'"}}]], y, uf) for y in [2025, 2026]]
        uf_map = _decode_uf_series(pbi_query({"version": "1.0.0", "queries": q_all, "cancelQueries": [], "modelId": 6220395}))
        uf_prov_map = _decode_uf_series(pbi_query({"version": "1.0.0", "queries": q_prov, "cancelQueries": [], "modelId": 6220395}))
        uf_susp_map = _decode_uf_series(pbi_query({"version": "1.0.0", "queries": q_susp, "cancelQueries": [], "modelId": 6220395}))
        uf_ob_map = {}
        if uf_obitos.get(uf, 0) > 0:
            q_ob = [_build_weekly_query([[{"Literal": {"Value": "'Confirmado'"}}]], y, uf, extra_where=ob_where) for y in years]
            uf_ob_map = _decode_uf_series(pbi_query({"version": "1.0.0", "queries": q_ob, "cancelQueries": [], "modelId": 6220395}))
        return uf, uf_map, uf_prov_map, uf_susp_map, uf_ob_map

    try:
        from concurrent.futures import ThreadPoolExecutor, as_completed
        with ThreadPoolExecutor(max_workers=6) as pool:
            futures = {pool.submit(_fetch_one_uf, uf): uf for uf in target_ufs}
            for fut in as_completed(futures):
                uf_code, uf_map, uf_prov_map, uf_susp_map, uf_ob_map = fut.result()
                uf_weekly[uf_code] = uf_map
                if uf_prov_map:
                    uf_weekly_provaveis[uf_code] = uf_prov_map
                if uf_susp_map:
                    uf_weekly_suspeitos[uf_code] = uf_susp_map
                if uf_ob_map:
                    uf_weekly_obitos[uf_code] = uf_ob_map
        uf_weekly = dict(sorted(uf_weekly.items()))
        uf_weekly_provaveis = dict(sorted(uf_weekly_provaveis.items()))
        uf_weekly_suspeitos = dict(sorted(uf_weekly_suspeitos.items()))
        uf_weekly_obitos = dict(sorted(uf_weekly_obitos.items()))
        print(f"  ✅ [PowerBI] Série semanal real coletada para {len(uf_weekly)} UFs (Confirmado/Provável/Suspeito/Óbitos).")
    except Exception as e:
        print(f"  ⚠️ [PowerBI] Falha parcial ao coletar série semanal por UF: {e}")

    return {
        "yearly_cases": yearly_cases,
        "yearly_provaveis": yearly_provaveis,
        "yearly_suspeitos": yearly_suspeitos,
        "yearly_obitos": yearly_obitos,
        "uf_totals": uf_totals,
        "uf_2026": uf_2026,
        "uf_obitos": uf_obitos,
        "uf_weekly": uf_weekly,
        "uf_weekly_provaveis": uf_weekly_provaveis,
        "uf_weekly_suspeitos": uf_weekly_suspeitos,
        "uf_weekly_obitos": uf_weekly_obitos,
        "raw": raw_responses
    }

def update_time_series_files(pbi_data):
    """
    Atualiza sincronizadamente:
    - src/data/time_series.ts (TypeScript compilável com exports estáticos)
    - public/data/time_series.json (JSON dinâmico para hydration em runtime)
    """
    ts_path = os.path.join(os.path.dirname(__file__), "..", "src", "data", "time_series.ts")
    with open(ts_path, "r", encoding="utf-8") as f:
        existing_ts = f.read()

    idx_weekly = existing_ts.find("export const weeklyByYearData")
    idx_series = existing_ts.find("export const epidemicTimeSeries")
    header = existing_ts[:idx_weekly]
    idx_fn = existing_ts.find("import { statesData }")
    if idx_fn == -1:
        idx_fn = existing_ts.find("export function getApplicableMilestones")
        footer = "import { statesData } from './epidemiology.ts';\n\n" + existing_ts[idx_fn:]
    else:
        # Garantir extensão .ts para compatibilidade Node ESM
        fn_part = existing_ts[idx_fn:]
        fn_part = fn_part.replace("from './epidemiology';", "from './epidemiology.ts';")
        footer = fn_part

    yearly_cases = pbi_data.get("yearly_cases", {})
    yearly_provaveis = pbi_data.get("yearly_provaveis", {})
    yearly_suspeitos = pbi_data.get("yearly_suspeitos", {})
    yearly_obitos = pbi_data.get("yearly_obitos", {})
    if not yearly_cases:
        print("⚠️ [Time Series] Sem dados anuais para atualizar time_series.ts.")
        return

    # 1. Construir weeklyByYearData (1 a 53)
    weekly_by_year = []
    for w in range(1, 54):
        item = {
            "semana": w,
            "2022": yearly_cases.get(2022, {}).get(w, 0),
            "2023": yearly_cases.get(2023, {}).get(w, 0),
            "2024": yearly_cases.get(2024, {}).get(w, 0),
            "2025": yearly_cases.get(2025, {}).get(w, 0),
            "2026": yearly_cases.get(2026, {}).get(w, 0),
        }
        weekly_by_year.append(item)

    # 2. Extrair dados históricos base (doses, obitos, marcos) da série anterior
    existing_map = {}
    try:
        series_str = existing_ts[idx_series:idx_fn]
        json_match = re.search(r"(\[\s*\{.*\}\s*\]);", series_str, re.DOTALL)
        if json_match:
            raw_parsed = json.loads(json_match.group(1))
            for pt in raw_parsed:
                existing_map[pt["semana"]] = pt
    except Exception as e:
        print(f"⚠️ [Time Series] Aviso ao ler pontos existentes da série temporal: {e}")

    # Determinar a última semana com dados ou em curso em 2026
    weeks_2026 = yearly_cases.get(2026, {})
    susp_2026 = pbi_data.get("yearly_suspeitos", {}).get(2026, {})
    cur_year, cur_week = get_current_epi_week_brt()
    active_weeks_2026 = [w for w, c in weeks_2026.items() if c > 0 or w <= 48 or susp_2026.get(w, 0) > 0]
    if cur_year == 2026:
        active_weeks_2026.append(min(cur_week, 52))
    elif cur_year > 2026:
        active_weeks_2026.append(52)
    max_week_2026 = max(active_weeks_2026) if active_weeks_2026 else 48

    # 3. Construir a série contínua completa desde 2022-SE22 até a semana máxima de 2026
    new_series = []
    cumulative_cases = 0
    cumulative_deaths = 0
    cumulative_doses = 0

    # Lista ordenada cronologicamente de semanas
    ordered_weeks = []
    for w in range(22, 53):
        ordered_weeks.append((2022, w))
    for y in [2023, 2024, 2025]:
        for w in range(1, 53):
            ordered_weeks.append((y, w))
    for w in range(1, max_week_2026 + 1):
        ordered_weeks.append((2026, w))

    recent_cases_queue = []

    for idx, (year, w) in enumerate(ordered_weeks):
        semana_str = f"{year}-SE{w:02d}"
        casos_novos = yearly_cases.get(year, {}).get(w, 0)
        casos_provaveis = yearly_provaveis.get(year, {}).get(w, 0)
        casos_suspeitos = yearly_suspeitos.get(year, {}).get(w, 0)
        casos_confirmados = max(0, casos_novos - casos_provaveis)
        cumulative_cases += casos_novos

        # Preservar dados de óbitos (sobrescrito quando PowerBI retorna EVOLUCAO == '1') e vacinas
        prev_point = existing_map.get(semana_str, {})
        obitos_novos = yearly_obitos[year].get(w, 0) if yearly_obitos else prev_point.get("obitosNovos", 0)
        cumulative_deaths += obitos_novos

        doses_novas = prev_point.get("dosesNovas", 0)
        # Sem fonte oficial semanal contínua (RNDS não aberta): não extrapolar ritmo semanal fixo
        if year == 2026 and w >= 46 and doses_novas == 65:
            doses_novas = 0
        cumulative_doses += doses_novas

        # Média móvel recente (últimas 3 semanas)
        recent_cases_queue.append(casos_novos)
        if len(recent_cases_queue) > 3:
            recent_cases_queue.pop(0)
        media_movel = int(round(sum(recent_cases_queue) / len(recent_cases_queue)))

        is_last_week = (idx == len(ordered_weeks) - 1)
        status_consolidacao = "preliminar_em_curso" if is_last_week else "consolidado"

        point = {
            "semana": semana_str,
            "ano": year,
            "semanaNum": w,
            "casosNovos": casos_novos,
            "casosConfirmados": casos_confirmados,
            "casosProvaveis": casos_provaveis,
            "casosSuspeitos": casos_suspeitos,
            "casosAcumulados": cumulative_cases,
            "obitosNovos": obitos_novos,
            "obitosAcumulados": cumulative_deaths,
            "dosesNovas": doses_novas,
            "dosesAcumuladas": cumulative_doses,
            "mediaMovel7d": media_movel,
            "tendencia3s": int(round(media_movel * 0.95)),
            "tendencia5s": int(round(media_movel * 0.92)),
            "statusConsolidacao": status_consolidacao
        }

        # Preservar marcos associados
        if "marco" in prev_point:
            point["marco"] = prev_point["marco"]
        if "marcoId" in prev_point:
            point["marcoId"] = prev_point["marcoId"]

        if is_last_week:
            point["dadosTempoReal"] = {
                "notaVigilancia": "Semana epidemiológica aberta em monitoramento contínuo. Sujeito à consolidação oficial pelo Ministério da Saúde."
            }

        new_series.append(point)

    # 4. Gravar src/data/time_series.ts
    uf_weekly = pbi_data.get("uf_weekly", {})
    uf_weekly_provaveis = pbi_data.get("uf_weekly_provaveis", {})
    uf_weekly_suspeitos = pbi_data.get("uf_weekly_suspeitos", {})
    uf_weekly_obitos = pbi_data.get("uf_weekly_obitos", {})
    weekly_json = json.dumps(weekly_by_year, indent=2)
    series_json = json.dumps(new_series, indent=2)
    uf_weekly_json = json.dumps(uf_weekly, ensure_ascii=False, indent=2)
    uf_prov_json = json.dumps(uf_weekly_provaveis, ensure_ascii=False, indent=2)
    uf_susp_json = json.dumps(uf_weekly_suspeitos, ensure_ascii=False, indent=2)
    uf_obitos_json = json.dumps(uf_weekly_obitos, ensure_ascii=False, indent=2)

    new_ts_content = (
        f"{header}export const weeklyByYearData: WeeklyByYearPoint[] = {weekly_json};\n\n"
        f"export const epidemicTimeSeries: EpidemiologicalWeekData[] = {series_json};\n\n"
        f"export const ufWeeklyCases: Record<string, Record<string, number>> = {uf_weekly_json};\n\n"
        f"export const ufWeeklyProvaveis: Record<string, Record<string, number>> = {uf_prov_json};\n\n"
        f"export const ufWeeklySuspeitos: Record<string, Record<string, number>> = {uf_susp_json};\n\n"
        f"export const ufWeeklyObitos: Record<string, Record<string, number>> = {uf_obitos_json};\n\n{footer}"
    )
    with open(ts_path, "w", encoding="utf-8") as f:
        f.write(new_ts_content)
    print(f"✅ [Time Series] Arquivo TypeScript atualizado em: {ts_path} ({len(new_series)} semanas compiladas)")

    # 5. Gravar public/data/time_series.json
    output_dir = os.path.join(os.path.dirname(__file__), "..", "public", "data")
    os.makedirs(output_dir, exist_ok=True)
    json_path = os.path.join(output_dir, "time_series.json")
    with open(json_path, "w", encoding="utf-8") as f:
        json.dump({
            "epidemicTimeSeries": new_series,
            "weeklyByYearData": weekly_by_year,
            "ufWeeklyCases": uf_weekly,
            "ufWeeklyProvaveis": uf_weekly_provaveis,
            "ufWeeklySuspeitos": uf_weekly_suspeitos,
            "ufWeeklyObitos": uf_weekly_obitos,
            "ultimaAtualizacao": datetime.now().isoformat(),
            "totalCasosConsolidados": cumulative_cases,
            "ultimaSemanaDisponivel": ordered_weeks[-1][0],
            "ultimaSemanaStr": ordered_weeks[-1]
        }, f, ensure_ascii=False, indent=2)
    print(f"✅ [Time Series] Snapshot público JSON salvo em: {json_path}")
    return max_week_2026

def update_epidemiology_files(pbi_data):
    """
    Atualiza sincronizadamente:
    - src/data/epidemiology.ts (TypeScript compilável com 27 UFs e nationalSummary)
    - public/data/epidemiology.json (JSON dinâmico para hydration em runtime)
    """
    ts_path = os.path.join(os.path.dirname(__file__), "..", "src", "data", "epidemiology.ts")
    with open(ts_path, "r", encoding="utf-8") as f:
        existing_ts = f.read()

    idx_summary = existing_ts.find("export const nationalSummary")
    idx_states = existing_ts.find("export const statesData")

    header = existing_ts[:idx_summary]

    uf_totals = pbi_data.get("uf_totals", {})
    uf_2026 = pbi_data.get("uf_2026", {})

    if not uf_totals or not uf_2026:
        raise RuntimeError("❌ [Update Data] Dados de PowerBI por UF ausentes ou inválidos. Abortando sem fallback numérico.")

    total_confirmados = sum(uf_totals.values())
    total_2026 = sum(uf_2026.values())

    marker = "export const statesData: StateEpidemiology[] = "
    if marker not in existing_ts:
        raise RuntimeError("❌ [Update Data] Marcador 'statesData' não encontrado em src/data/epidemiology.ts.")
    raw_states_json = existing_ts.split(marker, 1)[1].strip().rstrip(";")
    existing_states = json.loads(raw_states_json)
    if not isinstance(existing_states, list) or not existing_states:
        raise RuntimeError("❌ [Update Data] Lista 'statesData' vazia ou inválida em src/data/epidemiology.ts.")

    uf_obitos = pbi_data.get("uf_obitos", {})
    uf_weekly_provaveis = pbi_data.get("uf_weekly_provaveis", {})

    updated_states = []
    for st in existing_states:
        uf = st.get("uf")
        casos_total = uf_totals.get(uf, st.get("casosConfirmados", 0))
        casos_26 = uf_2026.get(uf, st.get("casosAno2026", 0))
        casos_prov = sum(uf_weekly_provaveis.get(uf, {}).values()) if uf_weekly_provaveis else st.get("casosProvaveis", 0)
        obitos = uf_obitos.get(uf, 0) if uf_obitos else st.get("obitos", 0)
        taxa_let = round((obitos / casos_total * 100), 2) if casos_total > 0 else 0.0

        # Determinar tendência baseada em 2026
        tend = "estavel"
        if casos_26 > 100:
            tend = "crescimento"
        elif casos_26 < 10:
            tend = "queda"

        updated_st = {
            **st,
            "casosConfirmados": casos_total,
            "casosProvaveis": casos_prov,
            "casosAno2026": casos_26,
            "obitos": obitos,
            "taxaLetalidade": taxa_let,
            "tendencia": tend
        }
        updated_states.append(updated_st)

    tz_brt = timezone(timedelta(hours=-3))
    now = datetime.now(tz_brt)

    # Consultar óbitos confirmados por Mpox (EVOLUCAO == '1') ao vivo no Power BI
    total_obitos = None
    try:
        ob_payload = {
            "version": "1.0.0",
            "queries": [{
                "Query": {
                    "Commands": [{
                        "SemanticQueryDataShapeCommand": {
                            "Query": {
                                "Version": 2,
                                "From": [
                                    {"Name": "m", "Entity": "MPX_TRATADO", "Type": 0},
                                    {"Name": "m1", "Entity": "medidas", "Type": 0},
                                    {"Name": "c", "Entity": "CLASSI_FIN_AJ", "Type": 0}
                                ],
                                "Select": [
                                    {"Column": {"Expression": {"SourceRef": {"Source": "m"}}, "Property": "EVOLUCAO"}, "Name": "MPX_TRATADO.EVOLUCAO"},
                                    {"Measure": {"Expression": {"SourceRef": {"Source": "m1"}}, "Property": "contagem_casos"}, "Name": "medidas.contagem_casos"}
                                ],
                                "Where": [
                                    {"Condition": {"In": {"Expressions": [{"Column": {"Expression": {"SourceRef": {"Source": "c"}}, "Property": "Nome_CLASSI_FIN"}}], "Values": [[{"Literal": {"Value": "'Confirmado'"}}]]}}}
                                ]
                            },
                            "Binding": {"Primary": {"Groupings": [{"Projections": [0, 1]}]}, "DataReduction": {"DataVolume": 3, "Primary": {"Window": {"Count": 100}}}, "Version": 1}
                        }
                    }]
                },
                "QueryId": "",
                "ApplicationContext": {"DatasetId": "1d744527-9e78-40da-8f36-00b834b82ab1", "Sources": [{"ReportId": "88811e30-9253-4cf3-8948-5cd953af4325"}]}
            }],
            "modelId": 6220395
        }
        ob_res = pbi_query(ob_payload)
        ob_rows, _ = decode_dsr_matrix(ob_res["results"][0]["result"]["data"]["dsr"]["DS"][0]["PH"], 2)
        for r in ob_rows:
            if str(r[0]) == "1" and isinstance(r[1], (int, float)):
                total_obitos = int(r[1])
    except Exception as e:
        print(f"  ⚠️ [Epidemiologia] Falha na consulta direta de EVOLUCAO: {e}")

    if total_obitos is None:
        yearly_obitos = pbi_data.get("yearly_obitos", {})
        if yearly_obitos:
            total_obitos = sum(sum(w.values()) for w in yearly_obitos.values())
        else:
            prev_match = re.search(r'"totalObitos"\s*:\s*(\d+)', existing_ts[:idx_states])
            if prev_match:
                total_obitos = int(prev_match.group(1))
            else:
                raise RuntimeError("❌ [Update Data] Não foi possível determinar totalObitos de PowerBI nem do snapshot anterior.")

    taxa_let_nac = round((total_obitos / total_confirmados * 100), 2) if total_confirmados > 0 else 0.0

    def _prev_summary_int(field_name):
        m = re.search(rf'"{field_name}"\s*:\s*(\d+)', existing_ts[:idx_states])
        return int(m.group(1)) if m else 0

    yearly_provaveis = pbi_data.get("yearly_provaveis", {})
    yearly_suspeitos = pbi_data.get("yearly_suspeitos", {})
    total_provaveis = sum(sum(w.values()) for w in yearly_provaveis.values()) if yearly_provaveis else _prev_summary_int("totalProvaveis")
    total_suspeitos = sum(sum(w.values()) for w in yearly_suspeitos.values()) if yearly_suspeitos else _prev_summary_int("totalSuspeitos")

    national_summary = {
        "ultimaAtualizacao": now.isoformat(),
        "totalConfirmados": total_confirmados,
        "totalProvaveis": total_provaveis,
        "totalSuspeitos": total_suspeitos,
        "totalAno2026": total_2026,
        "totalObitos": total_obitos,
        "taxaLetalidadeNacional": taxa_let_nac,
        "totalDosesDistribuidas": None,
        "totalDosesAplicadas": None,
        "perfilDemografico": {
            "faixaEtariaPredominante": "30 a 39 anos (Média: 33a, Mediana: 32a)",
            "idadeMedia": 33,
            "idadeMediana": 32,
            "porcentagemHSH": 65.0,
            "porcentagemMasculino": 93.0,
            "porcentagemPessoasVivendoComHIV": 35.5,
            "faixa18a49Anos": 94.5
        }
    }

    summary_json = json.dumps(national_summary, indent=2)
    states_json = json.dumps(updated_states, indent=2)

    new_ts_content = f"{header}export const nationalSummary: NationalSummary = {summary_json};\n\nexport const statesData: StateEpidemiology[] = {states_json};\n"
    with open(ts_path, "w", encoding="utf-8") as f:
        f.write(new_ts_content)
    print(f"✅ [Epidemiologia] Arquivo TypeScript atualizado em: {ts_path}")

    # Gravar public/data/epidemiology.json
    output_dir = os.path.join(os.path.dirname(__file__), "..", "public", "data")
    os.makedirs(output_dir, exist_ok=True)
    json_path = os.path.join(output_dir, "epidemiology.json")
    with open(json_path, "w", encoding="utf-8") as f:
        json.dump({
            "nationalSummary": national_summary,
            "statesData": updated_states
        }, f, ensure_ascii=False, indent=2)
    print(f"✅ [Epidemiologia] Snapshot público JSON salvo em: {json_path}")

def get_current_epi_week_brt(now=None):
    """Retorna (ano_epi, semana_epi) em Brasília (BRT, UTC-3) no padrão domingo-sábado."""
    tz_brt = timezone(timedelta(hours=-3))
    if now is None:
        now = datetime.now(tz_brt)
    year = now.year
    jan4 = datetime(year, 1, 4, tzinfo=tz_brt)
    start_sunday = jan4 - timedelta(days=(jan4.weekday() + 1) % 7)
    current_sunday = now - timedelta(days=(now.weekday() + 1) % 7)
    epi_week = int((current_sunday - start_sunday).days / 7) + 1
    if epi_week < 1:
        year -= 1
        jan4_prev = datetime(year, 1, 4, tzinfo=tz_brt)
        start_sunday_prev = jan4_prev - timedelta(days=(jan4_prev.weekday() + 1) % 7)
        epi_week = int((current_sunday - start_sunday_prev).days / 7) + 1
    return year, epi_week

def update_propagation_routes_file(pbi_data, max_week_2026=None):
    """Sincroniza public/data/propagation_routes.json com as séries semanais por UF até a semana atual."""
    routes_path = os.path.join(os.path.dirname(__file__), "..", "public", "data", "propagation_routes.json")
    if not os.path.exists(routes_path):
        return
    uf_weekly = pbi_data.get("uf_weekly", {})
    if not uf_weekly:
        return
    with open(routes_path, "r", encoding="utf-8") as f:
        routes_data = json.load(f)

    if max_week_2026 is None:
        cur_year, cur_week = get_current_epi_week_brt()
        max_week_2026 = min(cur_week, 52) if cur_year == 2026 else 52

    ordered_weeks = (
        [f"2022-SE{w:02d}" for w in range(22, 53)]
        + [f"{y}-SE{w:02d}" for y in (2023, 2024, 2025) for w in range(1, 53)]
        + [f"2026-SE{w:02d}" for w in range(1, max_week_2026 + 1)]
    )
    uf_codes = [u["uf"] for u in routes_data.get("ufs", [])]

    def _wave_for(sem):
        if sem <= "2023-SE10":
            return "ola_2022"
        if "2024-SE25" <= sem <= "2025-SE15":
            return "onda_2024"
        if sem >= "2026-SE37":
            return "rebrote_2026"
        return "interwave"

    new_weekly = []
    for sem in ordered_weeks:
        by_uf = {}
        for uf in uf_codes:
            val = int(uf_weekly.get(uf, {}).get(sem, 0) or 0)
            if val > 0:
                by_uf[uf] = val
        new_weekly.append({
            "semana": sem,
            "waveId": _wave_for(sem),
            "total": sum(by_uf.values()),
            "byUf": by_uf,
        })

    latest_week = ordered_weeks[-1]
    routes_data["weekly"] = new_weekly
    for w in routes_data.get("waves", []):
        if w.get("id") == "rebrote_2026":
            w["end"] = latest_week

    meta = routes_data.setdefault("metadata", {})
    meta["latestWeek"] = latest_week
    meta["totalWeeks"] = len(new_weekly)
    meta["totalConfirmed"] = sum(f["total"] for f in new_weekly)

    rebrote_weeks = [s for s in ordered_weeks if s >= "2026-SE37"]
    for u in routes_data.get("ufs", []):
        uf = u["uf"]
        u_map = uf_weekly.get(uf, {})
        u["totalCases"] = int(sum(int(u_map.get(s, 0) or 0) for s in ordered_weeks))
        r_vals = [(s, int(u_map.get(s, 0) or 0)) for s in rebrote_weeks if int(u_map.get(s, 0) or 0) > 0]
        if r_vals:
            peak_sem, peak_val = max(r_vals, key=lambda x: x[1])
            first_sem = r_vals[0][0]
            u.setdefault("ignition", {})["rebrote_2026"] = {
                "firstWeek": first_sem,
                "offsetWeeks": rebrote_weeks.index(first_sem),
                "peakWeek": peak_sem,
                "peakCases": peak_val,
                "totalCases": sum(v for _, v in r_vals),
            }

    with open(routes_path, "w", encoding="utf-8") as f:
        json.dump(routes_data, f, ensure_ascii=False, indent=2)
    print(f"✅ [Propagation Routes] Atualizado até {latest_week} ({len(new_weekly)} semanas).")

def update_sync_status():
    """
    Atualiza dinamicamente os metadados de sincronização (src/data/sync_status.ts e public/data/sync_status.json)
    com o timestamp real da execução e a agenda correta de vigilância em Brasília (BRT).
    Configurado para checagens 30 minutos após as consolidações oficiais.
    """
    tz_brt = timezone(timedelta(hours=-3))
    now = datetime.now(tz_brt)
    year, epi_week = get_current_epi_week_brt(now)
    
    semana_formatada = f"SE {epi_week}/{year}"
    proxima_semana = f"SE {epi_week + 1}/{year}"
    
    # Próxima checagem no minuto :30 (30 minutos após as emissões horárias)
    next_hourly = (now + timedelta(hours=1)).replace(minute=30, second=0, microsecond=0)
    
    # Próxima consolidação semanal oficial da SVSA/MS (terça-feira às 03:00 BRT -> checagem às 03:30 BRT)
    days_to_tuesday = (1 - now.weekday()) % 7
    if days_to_tuesday == 0 and now.hour >= 3:
        days_to_tuesday = 7
    next_consolidation = (now + timedelta(days=days_to_tuesday)).replace(hour=3, minute=30, second=0, microsecond=0)
    
    ultima_formatada = f"{now.strftime('%d/%m/%Y às %H:%M')} BRT ({semana_formatada})"
    proxima_formatada = f"{next_hourly.strftime('%d/%m às %H:%M')} BRT (Ciclo :30) • {next_consolidation.strftime('%d/%m às %H:%M')} BRT ({proxima_semana})"
    
    sync_content = f'''/**
 * Metadados Oficiais de Sincronização & Agenda de Atualização
 * Gerado automaticamente pelo pipeline de vigilância automatizada (scripts/update_data.py)
 * Ministério da Saúde (SVSA/CNIE) & Sinan / DATASUS
 * Configurado para execução automática 30 minutos após cada atualização oficial.
 */

export interface SyncMetadata {{
  ultimaAtualizacaoDados: string;      // Timestamp ISO ou legível do snapshot oficial
  ultimaAtualizacaoFormatada: string; // ex: "25/11/2026 às 17:30 BRT (SE 48/2026)"
  semanaEpidemiologica: string;        // "SE 48/2026"
  proximaAtualizacaoPrevista: string;  // Próxima checagem :30 e consolidação
  proximaSemanaPrevista: string;       // "SE 49/2026"
  periodicidadeOficial: string;        // "Horária adaptativa (:30 de cada hora) + Terças-feiras (SVSA/MS)"
  fontePrimaria: string;               // "DATASUS / Sinan / PowerBI Oficial MS & RSS"
  statusConexao: 'sincronizado' | 'pendente';
  cronSchedule: string;                // "30 * * * * (30 minutos após a hora)"
  emailContato: string;
}}

export const syncMetadata: SyncMetadata = {{
  ultimaAtualizacaoDados: "{now.isoformat()}",
  ultimaAtualizacaoFormatada: "{ultima_formatada}",
  semanaEpidemiologica: "{semana_formatada}",
  proximaAtualizacaoPrevista: "{proxima_formatada}",
  proximaSemanaPrevista: "{proxima_semana}",
  periodicidadeOficial: "Horária adaptativa (minuto :30 de cada hora das 07h às 22h BRT) + Terças-feiras 03:30 BRT (SVSA/MS)",
  fontePrimaria: "DATASUS / Sinan / PowerBI Ministério da Saúde & Feeds Oficiais",
  statusConexao: "sincronizado",
  cronSchedule: "30 * * * * via GitHub Actions (30 min após publicações oficiais)",
  emailContato: "357946931+sundiall@users.noreply.github.com"
}};
'''
    ts_path = os.path.join(os.path.dirname(__file__), "..", "src", "data", "sync_status.ts")
    with open(ts_path, "w", encoding="utf-8") as f:
        f.write(sync_content)
    print(f"✅ [Sync] Metadados atualizados com sucesso em: {ts_path}")

    # Snapshot público JSON
    json_path = os.path.join(os.path.dirname(__file__), "..", "public", "data", "sync_status.json")
    with open(json_path, "w", encoding="utf-8") as f:
        json.dump({
            "ultimaAtualizacaoDados": now.isoformat(),
            "ultimaAtualizacaoFormatada": ultima_formatada,
            "semanaEpidemiologica": semana_formatada,
            "proximaAtualizacaoPrevista": proxima_formatada,
            "proximaSemanaPrevista": proxima_semana,
            "statusConexao": "sincronizado"
        }, f, ensure_ascii=False, indent=2)
    print(f"✅ [Sync] Snapshot público salvo em: {json_path}")

def reconcile_epidemic_data(pbi_data):
    """
    Registra e reconcilia os metadados de fechamento da semana epidemiológica.
    """
    tz_brt = timezone(timedelta(hours=-3))
    now = datetime.now(tz_brt)
    year = now.year
    jan4 = datetime(year, 1, 4, tzinfo=tz_brt)
    start_sunday = jan4 - timedelta(days=(jan4.weekday() + 1) % 7)
    current_sunday = now - timedelta(days=(now.weekday() + 1) % 7)
    epi_week = int((current_sunday - start_sunday).days / 7) + 1
    current_semana = f"{year}-SE{epi_week:02d}"

    output_dir = os.path.join(os.path.dirname(__file__), "..", "public", "data")
    reconciliation_file = os.path.join(output_dir, "reconciliation_log.json")
    with open(reconciliation_file, "w", encoding="utf-8") as f:
        json.dump({
            "timestamp": now.isoformat(),
            "semanaAbertaEmCurso": current_semana,
            "statusConsolidacao": "preliminar_em_curso",
            "criterioSobrescrita": "Semanas encerradas consolidadas via PowerBI DAX; Semana aberta sob monitoramento horária",
            "proximoFechamentoPrevisto": "Terça-feira às 03:30 BRT (30 min após atualização SVSA/MS)"
        }, f, ensure_ascii=False, indent=2)
    print(f"✅ [Reconciliação] Registro preliminar salvo em: {reconciliation_file}")

def main():
    # 1. Coleta RSS
    items = fetch_rss_items()
    output_dir = os.path.join(os.path.dirname(__file__), "..", "public", "data")
    os.makedirs(output_dir, exist_ok=True)
    rss_file = os.path.join(output_dir, "latest_rss_feed.json")
    with open(rss_file, "w", encoding="utf-8") as f:
        json.dump({
            "ultimaAtualizacao": datetime.now().isoformat(),
            "totalItens": len(items),
            "itens": items
        }, f, ensure_ascii=False, indent=2)
    print(f"💾 [RSS] Salvo com sucesso em: {rss_file}")

    # 2. Coleta e decodificação PowerBI
    pbi_data = fetch_powerbi_data()

    if pbi_data and pbi_data.get("yearly_cases"):
        # Salvar snapshot bruto
        pbi_file = os.path.join(output_dir, "powerbi_raw_latest.json")
        with open(pbi_file, "w", encoding="utf-8") as f:
            json.dump(pbi_data.get("raw", {}), f, ensure_ascii=False)
        print(f"💾 [PowerBI] Snapshot bruto salvo em: {pbi_file}")

        # Atualizar arquivos de séries temporais
        max_w2026 = update_time_series_files(pbi_data)

        # Atualizar rotas de propagação (mapa por UF até a semana atual)
        update_propagation_routes_file(pbi_data, max_w2026)

        # Atualizar arquivos de epidemiologia
        update_epidemiology_files(pbi_data)

        # Reconciliação
        reconcile_epidemic_data(pbi_data)

    # 3. Atualizar metadados oficiais de sincronização e datas
    update_sync_status()

if __name__ == "__main__":
    main()

# MPOX Brasil — Registro Auditable de Predicciones Prospectivas (`forecast-ledger`)

Esta rama huérfana constituye el **libro mayor inmutable (*append-only forecast ledger*)** de pronósticos epidemiológicos prospectivos a $h = 1, 2 \text{ y } 3$ semanas para Mpox en Brasil, siguiendo el estándar internacional **CDC / ECDC Forecast Hub**.

> **Garantía de no-retroactividad (*Zero Hindsight Bias*):** Cada lote de predicciones se emite, hashea (`SHA-256`), etiqueta (`git tag`) y publica en GitHub **antes** de que transcurran o se consoliden las semanas epidemiológicas objetivo. Ningún archivo en `submissions/` ni en `manifests/` se sobrescribe jamás tras su emisión.

---

## 1. Modelos Registrados Prospectivamente

En cada corte semanal consolidado (`origin_week`) se registran en paralelo las proyecciones para **12 Unidades Federativas** (`SP, RJ, MG, CE, DF, PR, SC, GO, RS, BA, PE, AM`):

| `model_id` | Cobertura | Especificación congelada (sin reajuste ad-hoc) | Rol prospectivo |
| :--- | :---: | :--- | :--- |
| `timesfm_2p5_univariate` | 12 UFs | `google/timesfm-2.5-200m-pytorch` (`max_context=128`, cuantiles continuos `q10–q90`) | **Primario** en epicentros y focos autóctonos (`SP, RJ, CE, DF, AM`) |
| `timesfm_2p5_xreg_sprj_cascadelag13` | 9 UFs seguidoras | `TimesFM + XReg` (`xreg_mode='xreg + timesfm'`, `ridge=100.0`) con pulso líder causal `log1p(SP+RJ)` ($t-1$ en cascada + $t-3$ + gravedad demográfica) | **Primario** en estados receptores (`MG, PR, SC, GO, RS, BA, PE`) |
| `timesfm_2p5_xreg_sprj_obslag34` | 9 UFs seguidoras | `TimesFM + XReg` (`xreg_mode='xreg + timesfm'`, `ridge=25.0`) con rezagos observados puros `log1p(SP+RJ)` ($t-3, t-4$) | Comparador causal puro |
| `timesfm_2p5_hybrid_ensemble` | 9 UFs seguidoras | Promedio equitativo `0.5 * Univariado + 0.5 * CascadeLag13` | Ensamble de referencia |
| `timesfm_2p5_univariate_sens_prevweek` | 12 UFs | `TimesFM` truncado en `origin_week - 1` proyectado a $h+1$ pasos | Ancla de sensibilidad ante posible subregistro residual en `origin_week` |
| `naive_persistent` | 12 UFs | $\hat{y}_{t+h} = y_t$ | Baseline ingenuo obligatorio |

---

## 2. Estructura y Cadena de Custodia Criptográfica

```text
forecast-ledger/
├── README.md
├── ledger_status.json                        # Estado general del registro y verificación de integridad
├── submissions/                              # Archivos CSV write-once (1 por corte semanal emitido)
│   └── origin-2026-SE47_asof-2026-12-03_*.csv
├── manifests/                                # Manifiestos JSON encadenados por SHA-256 (prev_manifest_sha256)
│   └── origin-2026-SE47_asof-2026-12-03_*.manifest.json
└── evaluations/                              # Evaluación continua conforme cierran y consolidan nuevas semanas
    ├── predictions_vs_actuals.csv            # Cruce contra lectura preliminar (d=1) y consolidada (d>=3)
    ├── scorecard_by_model_horizon.csv        # MAE, RMSE, Sesgo, WIS y Cobertura PI 60% / 80%
    └── scorecard_by_uf.csv                   # Desempeño desglosado por estado y verificación del campeón
```

---

## 3. Cómo Verificar Externamente la Evidencia

1. **Sello temporal en GitHub:** Inspeccionar `git log --show-signature` / timestamps de commits y tags `forecast-origin-*` en `origin/forecast-ledger`.
2. **Integridad del dato de entrada:** Comparar `source_main_commit` y `canonical_panel_sha256` del manifiesto contra la rama `nowcasting-vintages` y contra `public/data/time_series.json` en `main`.
3. **Cadena inmutable (`Hash Chain`):** Cada manifiesto incluye el `SHA-256` exacto del CSV en `submissions/` y el `prev_manifest_sha256` del corte anterior; alterar cualquier predicción histórica rompe inmediatamente la verificación criptográfica.

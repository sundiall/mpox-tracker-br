# MPOX Brasil — Rama Dedicada de Cortes Epidemiológicos & Nowcasting Bayesiano (`nowcasting-vintages`)

Esta rama huérfana almacena de forma **inmutable y auditable** los cortes históricos (*data vintages*) de vigilancia epidemiológica de Mpox en Brasil extraídos del modelo semántico oficial del Ministerio de Salud (`SVSA / DATHI / SINAN`), con el objetivo de construir el **triángulo empírico de retraso de notificación y confirmación PCR ($N_{t, d}$)** requerido para **Nowcasting Bayesiano**.

> **Aislamiento arquitectónico:** Esta rama está completamente separada de `main` y **no dispara despliegues web en Firebase Hosting**. Cada archivo está enlazado criptográficamente (`SHA-256` + `commit SHA`) al commit exacto de `main` donde se observó el dato.

---

## 1. Por qué existe esta rama

El modelo público de PowerBI del Ministerio de Salud (`MPX_TRATADO`) expone únicamente la semana epidemiológica de notificación (`DT_NOTIFIC` / `SEMANA`), sin publicar la fecha de digitación (`DT_DIGITA`) ni la fecha de cierre diagnóstico de laboratorio (`DT_ENCERRA`). En consecuencia, cuando un caso sospechoso se confirma por PCR días o semanas después, **el conteo de semanas epidemiológicas pasadas se actualiza retroactivamente**.

La única forma exacta de reconstruir el triángulo de reporte $N_{t, d}$ (casos de la semana $t$ conocidos con un rezago de $d$ semanas) es preservar instantáneas inmutables a lo largo del tiempo.

---

## 2. Estructura de Directorios

```text
nowcasting-vintages/
├── README.md
├── vintages_index.json                      # Índice maestro con hashes SHA-256 y commits fuente en main
├── nowcasting_status.json                   # Estado de madurez muestral (periodos acumulados vs umbrales)
├── vintages/
│   ├── national/                            # Cortes nacionales (desde 2026-11-26, calendario SINAN 53 sem)
│   └── uf_panel/                            # Cortes completos 27 UFs x Semana (Confirmados + Prováveis)
└── triangles/
    ├── national_reporting_triangle.csv      # Triángulo longitudinal nacional (as_of_date x semana)
    ├── uf_reporting_triangle.csv            # Triángulo longitudinal por UF (27 UFs x semana x delay_weeks)
    └── bayesian_nowcast_latest.csv          # Estimación Dirichlet-NegBin de completitud y casos corregidos
```

---

## 3. Reglas de Madurez para Nowcasting Bayesiano (`Dirichlet–Negative Binomial`)

Sea $\pi = (\pi_0, \pi_1, \pi_2, \pi_3)$ el vector de probabilidades de reporte en los rezagos $d = 0, 1, 2, 3$ semanas ($D = 3$) y $F_d = \sum_{j=0}^d \pi_j$ la fracción acumulada de completitud:

| Nivel de Madurez | Cortes Semanales UF (`n_uf_periods`) | Régimen de Estimación | Uso en Pronóstico (`TimesFM`) |
| :--- | :---: | :--- | :--- |
| **Fase 1 — Semilla / Transición** | `1 – 3` semanas | Prior Dirichlet calibrado con revisiones nacionales (`SE44–SE48`) | Solo monitoreo diagnóstico; `TimesFM` usa corte consolidado + ancla de sensibilidad $t-1$ |
| **Fase 2 — Operativo Pooled** | `4 – 7` semanas | Posterior Beta-Dirichlet empírico agrupado nacional/regional | Habilita pre-ajuste de la última semana cerrada ($d=1$) |
| **Fase 3 — Jerárquico Completo** | `>= 8` semanas | Posterior jerárquico estratificado por UF y ventana móvil (8–12 sem) | Alimentación directa de cuantiles de nowcast a `TimesFM + XReg` |

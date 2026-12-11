import unittest
from datetime import datetime, timezone
from email.utils import parsedate_to_datetime
from pathlib import Path
import sys

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT / "scripts"))

import agentic_monitor


class TestPythonPipelines(unittest.TestCase):
    def test_update_data_has_no_synthetic_dose_extrapolation(self):
        src = (ROOT / "scripts" / "update_data.py").read_text(encoding="utf-8")
        self.assertNotIn("doses_novas = 65", src)
        self.assertNotIn('"statusEstoqueVacinas": "esgotado"', src)
        self.assertNotIn('"totalDosesDistribuidas": 48500', src)
        self.assertNotIn('"totalDosesAplicadas": 41200', src)
        self.assertNotIn('"totalObitos": 19', src)
        self.assertIn('"EVOLUCAO"', src)
        self.assertIn("yearly_obitos", src)
        self.assertIn("ob_queries", src)

    def test_agentic_monitor_converts_utc_pubdate_to_brasilia(self):
        # 2026-12-10 19:44 BRT == 2026-12-10 22:44 GMT
        dt1 = parsedate_to_datetime("Thu, 10 Dec 2026 22:44:00 GMT").astimezone(agentic_monitor.BRT_TZ)
        self.assertEqual(dt1.strftime("%Y-%m-%d"), "2026-12-10")

        # 2026-12-10 22:30 BRT == 2026-12-11 01:30 GMT (must stay 2026-12-10 in BRT)
        dt2 = parsedate_to_datetime("Fri, 11 Dec 2026 01:30:00 GMT").astimezone(agentic_monitor.BRT_TZ)
        self.assertEqual(dt2.strftime("%Y-%m-%d"), "2026-12-10")


if __name__ == "__main__":
    unittest.main()

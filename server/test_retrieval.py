import unittest
from main import select_context

class RetrievalTests(unittest.TestCase):
    def test_matches_company_text(self):
        self.assertIn("freight", select_context("We offer freight delivery.\n\nOur office opens Monday.", "freight rates"))
    def test_unknown(self):
        self.assertEqual(select_context("We offer freight delivery.", "dentist"), "")
    def test_blank(self):
        self.assertEqual(select_context("We offer freight delivery.", "what is it"), "")

if __name__ == "__main__":
    unittest.main()

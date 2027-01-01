"""Test the monitored district pages without contacting a live portal."""
from datetime import date
import unittest
from refresh import district_documents

title = '<title>Notifications | Malappuram</title>'
table = title + """<table><tr><th>Title</th><th>Description</th><th>Start Date</th>
<th>End Date</th><th>File</th></tr><tr><td>Sample</td><td>Example</td>
<td>05/03/2027</td><td>06/03/2027</td><td></td></tr></table>"""


class DistrictTest(unittest.TestCase):
    def parse(self, page, day=5):
        return district_documents(page.encode(), 'https://example.org/', date(2027, 3, day))

    def test_window(self):
        self.assertEqual(self.parse(table, 4), [])
        self.assertEqual(self.parse(table, 5)[0]['expires'], '2027-03-06')
        self.assertEqual(self.parse(table, 6)[0]['starts'], '2027-03-05')
        self.assertEqual(self.parse(table, 7), [])

    def test_empty_and_changed_layout(self):
        self.assertEqual(self.parse(title + 'Sorry, no notice matched this category.'), [])
        for page in [title, table.replace('End Date', 'Posted'), table.replace('06/03', '01/03')]:
            with self.assertRaises(ValueError):
                self.parse(page)


if __name__ == '__main__':
    unittest.main()

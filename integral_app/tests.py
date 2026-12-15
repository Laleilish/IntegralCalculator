from django.test import TestCase
from django.urls import reverse


class IntegralCalculatorViewTests(TestCase):
    def test_get_home_page(self):
        response = self.client.get(reverse('integral_app:home'))
        self.assertEqual(response.status_code, 200)
        self.assertTemplateUsed(response, 'integral_app/index.html')
        self.assertContains(response, 'static/integral_app/images/integral.png')
        self.assertContains(response, 'id="theme-toggle"')
        self.assertContains(response, 'id="live-preview"')
        self.assertContains(response, 'Belum ada perhitungan')
        self.assertNotContains(response, 'polyfill.io')
        self.assertNotContains(response, 'imgur.com')
        self.assertNotIn('\u2014', response.content.decode('utf-8'))

    def test_indefinite_integral_variations(self):
        for expr in ('x**2', 'x^2', '2x + 1', 'sin(x)'):
            with self.subTest(expr=expr):
                response = self.client.post(
                    reverse('integral_app:home'),
                    {'integral_type': 'indefinite', 'function': expr},
                )
                self.assertEqual(response.status_code, 200)
                self.assertIsNone(response.context['error'])
                self.assertIsNotNone(response.context['result'])
                self.assertTrue(response.context['result_latex'])
                self.assertContains(response, 'class="result"')
                self.assertContains(response, 'id="copy-latex-btn"')
                self.assertNotIn('\u2014', response.content.decode('utf-8'))

    def test_definite_integral_positive_result(self):
        response = self.client.post(
            reverse('integral_app:home'),
            {
                'integral_type': 'definite',
                'function': 'x**2',
                'lower_limit': '0',
                'upper_limit': '2',
            },
        )
        self.assertEqual(response.status_code, 200)
        self.assertIsNone(response.context['error'])
        self.assertEqual(response.context['result'], 2.67)
        self.assertIn('2.67', response.context['result_latex'])
        self.assertContains(response, '2.67')
        self.assertContains(response, 'Aturan pangkat:')

    def test_definite_integral_zero_result_renders(self):
        response = self.client.post(
            reverse('integral_app:home'),
            {
                'integral_type': 'definite',
                'function': 'x',
                'lower_limit': '-1',
                'upper_limit': '1',
            },
        )
        self.assertEqual(response.status_code, 200)
        self.assertIsNone(response.context['error'])
        self.assertEqual(response.context['result'], 0.0)
        self.assertContains(response, 'class="result"')
        self.assertContains(response, '0.0')

    def test_validation_errors(self):
        invalid_payloads = [
            {'integral_type': 'definite', 'function': '', 'lower_limit': '0', 'upper_limit': '1'},
            {'integral_type': 'definite', 'function': 'x**2', 'lower_limit': '', 'upper_limit': '1'},
            {'integral_type': 'definite', 'function': 'x**2', 'lower_limit': 'abc', 'upper_limit': '1'},
            {'integral_type': 'unknown', 'function': 'x**2'},
            {'integral_type': 'indefinite', 'function': 'y + 1'},
            {'integral_type': 'indefinite', 'function': "__import__('os')"},
        ]
        for payload in invalid_payloads:
            with self.subTest(payload=payload):
                response = self.client.post(reverse('integral_app:home'), payload)
                self.assertEqual(response.status_code, 200)
                self.assertIsNotNone(response.context['error'])
                self.assertContains(response, 'state-error error')
                self.assertNotIn('\u2014', response.content.decode('utf-8'))

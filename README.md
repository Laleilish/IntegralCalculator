# Kalkulator Integral (Django 6.1 + SymPy)

Aplikasi web sederhana untuk menghitung integral tentu (*definite*) dan integral tak tentu (*indefinite*) lengkap dengan langkah penyelesaian menggunakan **Django** dan **SymPy**.

## Struktur Folder

```text
matdas-integral/
├── .gitignore
├── README.md
├── requirements.txt
├── manage.py
├── config/
│   ├── __init__.py
│   ├── asgi.py
│   ├── settings.py
│   ├── urls.py
│   └── wsgi.py
└── integral_app/
    ├── __init__.py
    ├── admin.py
    ├── apps.py
    ├── migrations/
    │   └── __init__.py
    ├── models.py
    ├── static/
    │   └── integral_app/
    │       ├── css/
    │       │   └── style.css
    │       ├── images/
    │       │   └── integral.png
    │       └── js/
    │           └── calculator.js
    ├── templates/
    │   └── integral_app/
    │       └── index.html
    ├── tests.py
    ├── urls.py
    └── views.py
```

## Cara Menjalankan

1. Masuk ke folder project:
   ```bash
   cd matdas-integral
   ```
2. Install dependencies:
   ```bash
   pip install -r requirements.txt
   ```
3. Jalankan migrasi database:
   ```bash
   python manage.py migrate
   ```
4. Jalankan development server:
   ```bash
   python manage.py runserver
   ```
5. Buka browser ke `http://127.0.0.1:8000/`.

## Menjalankan Unit Test

```bash
python manage.py test
```

import math

from django.shortcuts import render
from sympy import (
    Abs,
    E,
    Float,
    Integral,
    Integer,
    Rational,
    Symbol,
    acos,
    asin,
    atan,
    cos,
    cosh,
    cot,
    csc,
    exp,
    integrate,
    latex,
    log,
    pi,
    sec,
    sin,
    sinh,
    sqrt,
    symbols,
    tan,
    tanh,
)
from sympy.parsing.sympy_parser import (
    convert_xor,
    implicit_multiplication_application,
    parse_expr,
    standard_transformations,
)

MAX_FUNCTION_LENGTH = 200
POWER_RULE_TEXT = (
    r"Aturan pangkat: \( \int x^n \, dx = \frac{x^{n+1}}{n+1} + C \), untuk \( n \neq -1 \)"
)
GENERAL_RULE_TEXT = (
    r"Aturan integrasi: cari antiturunan \( F(x) \) sehingga \( F'(x) = f(x) \)"
)
PARSE_TRANSFORMATIONS = standard_transformations + (
    implicit_multiplication_application,
    convert_xor,
)
SAFE_GLOBALS = {
    "__builtins__": {},
    "Symbol": Symbol,
    "Integer": Integer,
    "Float": Float,
    "Rational": Rational,
}


def _parse_function_expr(func_str, x):
    """Safely parse a mathematical expression in variable x using SymPy."""
    if len(func_str) > MAX_FUNCTION_LENGTH:
        raise ValueError(
            f"Fungsi terlalu panjang (maksimal {MAX_FUNCTION_LENGTH} karakter)."
        )
    if "__" in func_str:
        raise ValueError("Ekspresi fungsi tidak valid.")

    local_dict = {
        "x": x,
        "sin": sin,
        "cos": cos,
        "tan": tan,
        "sec": sec,
        "csc": csc,
        "cot": cot,
        "asin": asin,
        "acos": acos,
        "atan": atan,
        "sinh": sinh,
        "cosh": cosh,
        "tanh": tanh,
        "exp": exp,
        "log": log,
        "ln": log,
        "sqrt": sqrt,
        "abs": Abs,
        "Abs": Abs,
        "pi": pi,
        "e": E,
        "E": E,
    }
    expr = parse_expr(
        func_str,
        local_dict=local_dict,
        global_dict=SAFE_GLOBALS,
        transformations=PARSE_TRANSFORMATIONS,
    )
    if not hasattr(expr, "free_symbols"):
        raise ValueError("Ekspresi fungsi tidak valid.")
    if not expr.free_symbols.issubset({x}):
        raise ValueError(
            "Gunakan variabel x saja untuk fungsi yang akan diintegralkan."
        )
    return expr


def _parse_finite_limit(raw_value):
    """Parse a limit string into a finite float, raising ValueError if invalid."""
    if not raw_value:
        raise ValueError("Batas integral tidak boleh kosong.")
    value = float(raw_value)
    if not math.isfinite(value):
        raise ValueError("Batas integral harus berupa bilangan berhingga.")
    return value


def _eval_real_float(expr, x, point):
    """Evaluate a SymPy expression at a real point and return a rounded float."""
    evaluated = expr.subs(x, point).evalf()
    if not (evaluated.is_real and evaluated.is_finite):
        raise ValueError("Hasil evaluasi integral pada batas tidak terdefinisi atau kompleks.")
    return round(float(evaluated), 2)


def calculate_integral(request):
    """Render and process definite and indefinite integral calculations."""
    result = None
    result_latex = ""
    error = None
    steps = []

    integral_type = "definite"
    function_input = ""
    lower_limit_raw = ""
    upper_limit_raw = ""

    if request.method == "POST":
        function_input = request.POST.get("function", "").strip()
        integral_type = request.POST.get("integral_type", "").strip() or "definite"
        lower_limit_raw = request.POST.get("lower_limit", "").strip()
        upper_limit_raw = request.POST.get("upper_limit", "").strip()
        x = symbols("x")

        if not function_input:
            error = "Harap masukkan fungsi yang valid."
        else:
            try:
                expr = _parse_function_expr(function_input, x)
                steps.append(
                    rf"Fungsi yang akan diintegralkan: \( {latex(expr)} \)"
                )

                indefinite_integral = integrate(expr, x)
                if indefinite_integral.has(Integral):
                    error = "Fungsi tidak dapat diintegralkan secara simbolik."
                elif integral_type == "definite":
                    try:
                        lower_limit = _parse_finite_limit(lower_limit_raw)
                        upper_limit = _parse_finite_limit(upper_limit_raw)

                        rule_text = (
                            POWER_RULE_TEXT
                            if expr.is_polynomial(x)
                            else GENERAL_RULE_TEXT
                        )
                        steps.append(rule_text)
                        steps.append(
                            rf"Langkah 2: Batas integral adalah: "
                            rf"\( \text{{Batas bawah}} = {lower_limit}, \text{{Batas atas}} = {upper_limit} \)"
                        )
                        steps.append(
                            rf"Langkah 3: Integral tak tentu dari fungsi ini adalah: "
                            rf"\( \int {latex(expr)} \, dx = {latex(indefinite_integral)} + C \)"
                        )

                        upper_eval = _eval_real_float(indefinite_integral, x, upper_limit)
                        lower_eval = _eval_real_float(indefinite_integral, x, lower_limit)

                        steps.append(
                            rf"Langkah 4: Evaluasi hasil integral pada batas atas ({upper_limit}): "
                            rf"\( {latex(indefinite_integral)} \big|^{{x={upper_limit}}} = {upper_eval} \)"
                        )
                        steps.append(
                            rf"Langkah 5: Evaluasi hasil integral pada batas bawah ({lower_limit}): "
                            rf"\( {latex(indefinite_integral)} \big|_{{x={lower_limit}}} = {lower_eval} \)"
                        )

                        result = round(upper_eval - lower_eval, 2)
                        result_latex = (
                            rf"\int_{{{lower_limit}}}^{{{upper_limit}}} {latex(expr)} \, dx = {result}"
                        )
                        steps.append(
                            rf"Langkah 6: Hasil integral definit dihitung dengan: "
                            rf"\( \int_{{{lower_limit}}}^{{{upper_limit}}} {latex(expr)} \, dx = {upper_eval} - {lower_eval} = {result} \)"
                        )
                    except ValueError as exc:
                        if "could not convert string to float" in str(exc):
                            error = "Batas integral tidak valid. Harap masukkan angka yang valid."
                        else:
                            error = f"Batas integral tidak valid: {exc}"
                    except (TypeError, ZeroDivisionError, ArithmeticError) as exc:
                        error = f"Terjadi kesalahan saat menghitung integral definit: {exc}"

                elif integral_type == "indefinite":
                    rule_text = (
                        POWER_RULE_TEXT
                        if expr.is_polynomial(x)
                        else GENERAL_RULE_TEXT
                    )
                    steps.append(rule_text)
                    result = f"{latex(indefinite_integral)} + C"
                    result_latex = (
                        rf"\int {latex(expr)} \, dx = {latex(indefinite_integral)} + C"
                    )
                    steps.append(
                        rf"Langkah 1: Integral tak tentu dari fungsi ini adalah: "
                        rf"\( \int {latex(expr)} \, dx = {latex(indefinite_integral)} + C \)"
                    )
                else:
                    error = "Tipe integral yang dipilih tidak valid."

            except ValueError as exc:
                error = f"Terjadi kesalahan saat memproses fungsi: {exc}"
            except Exception as exc:
                error = f"Terjadi kesalahan saat memproses fungsi: {exc}"

    context = {
        "result": result,
        "result_latex": result_latex,
        "error": error,
        "steps": steps,
        "integral_type": integral_type,
        "function_input": function_input,
        "lower_limit": lower_limit_raw,
        "upper_limit": upper_limit_raw,
    }
    return render(request, "integral_app/index.html", context)

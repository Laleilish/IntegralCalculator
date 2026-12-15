function toggleLimits() {
    const integralTypeSelect = document.querySelector('select[name="integral_type"]');
    const upperLimit = document.querySelector('.upper-limit');
    const lowerLimit = document.querySelector('.lower-limit');

    if (!integralTypeSelect || !upperLimit || !lowerLimit) {
        return;
    }

    const isIndefinite = integralTypeSelect.value === 'indefinite';
    upperLimit.style.display = isIndefinite ? 'none' : 'block';
    lowerLimit.style.display = isIndefinite ? 'none' : 'block';
    upperLimit.required = !isIndefinite;
    lowerLimit.required = !isIndefinite;
}

function renderMathJax() {
    if (window.MathJax && typeof window.MathJax.typesetPromise === 'function') {
        window.MathJax.typesetPromise().catch((err) => {
            console.error('MathJax rendering error:', err);
        });
    }
}

document.addEventListener('DOMContentLoaded', () => {
    const integralTypeSelect = document.querySelector('select[name="integral_type"]');
    if (integralTypeSelect) {
        integralTypeSelect.addEventListener('change', toggleLimits);
    }

    toggleLimits();
    renderMathJax();
});

function getSelectedIntegralType() {
    const checked = document.querySelector('input[name="integral_type"]:checked');
    return checked ? checked.value : 'definite';
}

function setSelectedIntegralType(type) {
    const radio = document.querySelector(`input[name="integral_type"][value="${type}"]`);
    if (radio) {
        radio.checked = true;
    }
}

function toggleLimits() {
    const integralType = getSelectedIntegralType();
    const limitsGroup = document.getElementById('limits-group');
    const upperLimit = document.getElementById('upper-limit-input');
    const lowerLimit = document.getElementById('lower-limit-input');

    if (!limitsGroup || !upperLimit || !lowerLimit) {
        return;
    }

    const isIndefinite = integralType === 'indefinite';
    limitsGroup.hidden = isIndefinite;
    upperLimit.required = !isIndefinite;
    lowerLimit.required = !isIndefinite;
}

function toPreviewLatex(raw) {
    let expr = raw.trim();
    if (!expr) {
        return '';
    }
    expr = expr.replace(/\*\*/g, '^');
    expr = expr.replace(/\*/g, ' \\cdot ');
    expr = expr.replace(/\bsqrt\(([^)]+)\)/g, '\\sqrt{$1}');
    expr = expr.replace(/\b(sin|cos|tan|sec|csc|cot|asin|acos|atan|sinh|cosh|tanh|ln|log|exp)\b/g, '\\$1');
    expr = expr.replace(/\bpi\b/g, '\\pi');
    return expr;
}

let previewTimer = null;

function renderMathJaxNodes(nodes) {
    if (window.MathJax && typeof window.MathJax.typesetPromise === 'function') {
        window.MathJax.typesetPromise(nodes).catch((err) => {
            console.error('MathJax rendering error:', err);
        });
    }
}

function updateLivePreview(immediate = false) {
    const previewEl = document.getElementById('live-preview');
    const functionInput = document.getElementById('function-input');
    const upperInput = document.getElementById('upper-limit-input');
    const lowerInput = document.getElementById('lower-limit-input');

    if (!previewEl || !functionInput) {
        return;
    }

    const rawFn = functionInput.value.trim();
    if (!rawFn) {
        previewEl.textContent = 'Ketik fungsi untuk melihat pratinjau notasi';
        return;
    }

    const exprLatex = toPreviewLatex(rawFn);
    const integralType = getSelectedIntegralType();
    let tex = '';

    if (integralType === 'definite') {
        const lower = lowerInput && lowerInput.value.trim() ? lowerInput.value.trim() : 'a';
        const upper = upperInput && upperInput.value.trim() ? upperInput.value.trim() : 'b';
        tex = `\\( \\int_{${lower}}^{${upper}} \\left( ${exprLatex} \\right) \\, dx \\)`;
    } else {
        tex = `\\( \\int \\left( ${exprLatex} \\right) \\, dx \\)`;
    }

    previewEl.textContent = tex;

    const runTypeset = () => renderMathJaxNodes([previewEl]);
    if (immediate) {
        runTypeset();
        return;
    }

    clearTimeout(previewTimer);
    previewTimer = setTimeout(runTypeset, 150);
}

function syncThemeToggleUI(theme) {
    const toggleBtn = document.getElementById('theme-toggle');
    if (!toggleBtn) {
        return;
    }
    const isDark = theme === 'dark';
    const label = isDark ? 'Aktifkan mode terang' : 'Aktifkan mode gelap';
    toggleBtn.setAttribute('aria-label', label);
    toggleBtn.setAttribute('title', label);
    toggleBtn.setAttribute('aria-pressed', isDark ? 'true' : 'false');
}

function setupThemeToggle() {
    const toggleBtn = document.getElementById('theme-toggle');
    if (!toggleBtn) {
        return;
    }

    const initialTheme = document.documentElement.dataset.theme === 'dark' ? 'dark' : 'light';
    syncThemeToggleUI(initialTheme);

    toggleBtn.addEventListener('click', () => {
        const current = document.documentElement.dataset.theme === 'dark' ? 'dark' : 'light';
        const next = current === 'dark' ? 'light' : 'dark';
        document.documentElement.dataset.theme = next;
        try {
            localStorage.setItem('integral-theme', next);
        } catch (err) {
            console.warn('Unable to store theme preference:', err);
        }
        syncThemeToggleUI(next);
    });
}

function insertAtCursor(input, snippet) {
    const start = typeof input.selectionStart === 'number' ? input.selectionStart : input.value.length;
    const end = typeof input.selectionEnd === 'number' ? input.selectionEnd : input.value.length;
    const before = input.value.slice(0, start);
    const after = input.value.slice(end);
    input.value = before + snippet + after;
    const nextPos = start + snippet.length;
    input.focus();
    if (typeof input.setSelectionRange === 'function') {
        input.setSelectionRange(nextPos, nextPos);
    }
}

function showClientError(message) {
    const box = document.getElementById('client-error');
    const msgEl = document.getElementById('client-error-msg');
    if (box && msgEl) {
        msgEl.textContent = message;
        box.hidden = false;
    }
}

function clearClientError() {
    const box = document.getElementById('client-error');
    if (box) {
        box.hidden = true;
    }
}

function copyTextFallback(text) {
    const textarea = document.createElement('textarea');
    textarea.value = text;
    textarea.setAttribute('readonly', '');
    textarea.style.position = 'fixed';
    textarea.style.opacity = '0';
    document.body.appendChild(textarea);
    textarea.select();
    document.execCommand('copy');
    document.body.removeChild(textarea);
}

function setupCopyLatex() {
    const copyBtn = document.getElementById('copy-latex-btn');
    if (!copyBtn) {
        return;
    }

    let resetTimer = null;
    copyBtn.addEventListener('click', async () => {
        const latexText = copyBtn.getAttribute('data-latex') || '';
        if (!latexText) {
            return;
        }
        try {
            if (navigator.clipboard && typeof navigator.clipboard.writeText === 'function') {
                await navigator.clipboard.writeText(latexText);
            } else {
                copyTextFallback(latexText);
            }
            copyBtn.textContent = 'Tersalin';
            clearTimeout(resetTimer);
            resetTimer = setTimeout(() => {
                copyBtn.textContent = 'Salin LaTeX';
            }, 2000);
        } catch (err) {
            copyTextFallback(latexText);
            copyBtn.textContent = 'Tersalin';
            clearTimeout(resetTimer);
            resetTimer = setTimeout(() => {
                copyBtn.textContent = 'Salin LaTeX';
            }, 2000);
        }
    });
}

document.addEventListener('DOMContentLoaded', () => {
    setupThemeToggle();
    setupCopyLatex();

    const form = document.getElementById('integral-form');
    const functionInput = document.getElementById('function-input');
    const upperInput = document.getElementById('upper-limit-input');
    const lowerInput = document.getElementById('lower-limit-input');
    const resetBtn = document.getElementById('reset-btn');
    const submitBtn = document.getElementById('submit-btn');
    const loadingBanner = document.getElementById('loading-state');
    const outputSheet = document.getElementById('output-sheet');

    document.querySelectorAll('input[name="integral_type"]').forEach((radio) => {
        radio.addEventListener('change', () => {
            clearClientError();
            toggleLimits();
            updateLivePreview(true);
        });
    });

    [functionInput, upperInput, lowerInput].forEach((input) => {
        if (input) {
            input.addEventListener('input', () => {
                clearClientError();
                updateLivePreview(false);
            });
        }
    });

    document.querySelectorAll('.insert-chip').forEach((chip) => {
        chip.addEventListener('click', () => {
            if (!functionInput) {
                return;
            }
            clearClientError();
            insertAtCursor(functionInput, chip.getAttribute('data-insert') || '');
            updateLivePreview(true);
        });
    });

    document.querySelectorAll('.preset-btn').forEach((preset) => {
        preset.addEventListener('click', () => {
            clearClientError();
            const type = preset.getAttribute('data-type') || 'definite';
            setSelectedIntegralType(type);
            toggleLimits();

            if (functionInput) {
                functionInput.value = preset.getAttribute('data-fn') || '';
            }
            if (lowerInput) {
                lowerInput.value = preset.getAttribute('data-lower') || '';
            }
            if (upperInput) {
                upperInput.value = preset.getAttribute('data-upper') || '';
            }

            updateLivePreview(true);
            if (submitBtn) {
                submitBtn.focus();
            }
        });
    });

    if (resetBtn) {
        resetBtn.addEventListener('click', () => {
            clearClientError();
            setSelectedIntegralType('definite');
            toggleLimits();
            if (functionInput) {
                functionInput.value = '';
                functionInput.focus();
            }
            if (lowerInput) {
                lowerInput.value = '';
            }
            if (upperInput) {
                upperInput.value = '';
            }
            updateLivePreview(true);
        });
    }

    if (form) {
        form.addEventListener('submit', (event) => {
            clearClientError();
            const fnVal = functionInput ? functionInput.value.trim() : '';
            const type = getSelectedIntegralType();

            if (!fnVal) {
                event.preventDefault();
                showClientError('Harap masukkan fungsi matematika pada kolom f(x) sebelum menghitung.');
                if (functionInput) {
                    functionInput.focus();
                }
                return;
            }

            if (type === 'definite') {
                const lowerVal = lowerInput ? lowerInput.value.trim() : '';
                const upperVal = upperInput ? upperInput.value.trim() : '';
                if (!lowerVal || !upperVal) {
                    event.preventDefault();
                    showClientError('Harap isi batas bawah (a) dan batas atas (b) untuk integral tentu.');
                    if (!upperVal && upperInput) {
                        upperInput.focus();
                    } else if (lowerInput) {
                        lowerInput.focus();
                    }
                    return;
                }
            }

            if (loadingBanner) {
                loadingBanner.hidden = false;
            }
            if (outputSheet) {
                outputSheet.setAttribute('aria-busy', 'true');
            }
            if (submitBtn) {
                submitBtn.disabled = true;
                submitBtn.textContent = 'Menghitung...';
            }
        });
    }

    toggleLimits();
    updateLivePreview(true);
    renderMathJaxNodes();

    const mathJaxScript = document.getElementById('MathJax-script');
    if (mathJaxScript) {
        mathJaxScript.addEventListener('load', () => {
            updateLivePreview(true);
            renderMathJaxNodes();
        });
    }
});

document.addEventListener('DOMContentLoaded', () => {
    // Nav scroll state
    const nav = document.getElementById('main-nav');
    if (nav) {
        const updateNav = () => {
            nav.classList.toggle('scrolled', window.scrollY > 40);
        };
        updateNav();
        window.addEventListener('scroll', updateNav, { passive: true });
    }

    // Analytics helper (preserves existing GTM/gtag integration)
    const trackEvent = (eventName, eventParams = {}) => {
        try {
            if (typeof gtag === 'function') {
                gtag('event', eventName, eventParams);
            }
            if (typeof dataLayer !== 'undefined' && Array.isArray(dataLayer)) {
                dataLayer.push({ event: eventName, ...eventParams });
            }
        } catch (e) {
            console.warn('Analytics tracking failed', e);
        }
    };

    // Accessible form validation + Web3Forms submit
    const contactForm = document.getElementById('contact-form');
    if (contactForm) {
        const errorSummary = document.getElementById('form-error-summary');
        const fields = [
            {
                el: document.getElementById('nombre'),
                errorEl: document.getElementById('nombre-error'),
                emptyMsg: 'Ingresá tu nombre.'
            },
            {
                el: document.getElementById('empresa'),
                errorEl: document.getElementById('empresa-error'),
                emptyMsg: 'Indicá tu empresa y rol.'
            },
            {
                el: document.getElementById('contacto-input'),
                errorEl: document.getElementById('contacto-input-error'),
                emptyMsg: 'Dejá un email o número de WhatsApp para responderte.'
            },
            {
                el: document.getElementById('preocupacion'),
                errorEl: document.getElementById('preocupacion-error'),
                emptyMsg: 'Contame brevemente qué situación u oportunidad querés conversar.'
            }
        ].filter((f) => f.el && f.errorEl);

        const validateField = (field) => {
            const value = field.el.value.trim();
            if (!value) {
                field.el.setAttribute('aria-invalid', 'true');
                field.errorEl.textContent = field.emptyMsg;
                field.errorEl.hidden = false;
                return field.emptyMsg;
            }
            field.el.removeAttribute('aria-invalid');
            field.errorEl.textContent = '';
            field.errorEl.hidden = true;
            return null;
        };

        const clearSummary = () => {
            if (errorSummary) {
                errorSummary.hidden = true;
                errorSummary.innerHTML = '';
            }
        };

        const showSummary = (title, items) => {
            if (!errorSummary) return;
            const listHtml = items.length
                ? `<ul>${items.map((item) => (item.id ? `<li><a href="#${item.id}">${item.message}</a></li>` : `<li>${item.message}</li>`)).join('')}</ul>`
                : '';
            errorSummary.innerHTML = `<strong>${title}</strong>${listHtml}`;
            errorSummary.hidden = false;
            errorSummary.focus();
        };

        fields.forEach((field) => {
            field.el.addEventListener('blur', () => {
                validateField(field);
            });
            field.el.addEventListener('input', () => {
                if (field.el.getAttribute('aria-invalid') === 'true') {
                    validateField(field);
                }
            });
        });

        contactForm.addEventListener('submit', async function (e) {
            e.preventDefault();
            clearSummary();

            const btn = contactForm.querySelector('button[type="submit"]');
            const botcheck = contactForm.querySelector('input[name="botcheck"]');

            if (botcheck && botcheck.checked) {
                return;
            }

            const errors = [];
            fields.forEach((field) => {
                const msg = validateField(field);
                if (msg) {
                    errors.push({ id: field.el.id, message: msg });
                }
            });

            if (errors.length > 0) {
                showSummary('Revisá los siguientes campos antes de enviar:', errors);
                return;
            }

            trackEvent('form_submit_start', { form_id: 'contact-form' });

            const originalText = btn.textContent;
            btn.disabled = true;
            btn.setAttribute('aria-busy', 'true');
            btn.textContent = 'Enviando...';

            try {
                const response = await fetch(contactForm.action, {
                    method: 'POST',
                    body: new FormData(contactForm),
                    headers: {
                        'Accept': 'application/json'
                    }
                });

                const data = await response.json().catch(() => ({}));

                if (response.ok && data.success === true) {
                    trackEvent('form_submit_success', { form_id: 'contact-form' });
                    contactForm.hidden = true;
                    const successMsg = document.getElementById('form-success');
                    if (successMsg) {
                        successMsg.hidden = false;
                        successMsg.focus();
                        successMsg.scrollIntoView({ behavior: 'smooth', block: 'center' });
                    }
                } else {
                    throw new Error(data.message || 'El servicio no confirmó el envío.');
                }
            } catch (err) {
                trackEvent('form_submit_error', {
                    form_id: 'contact-form',
                    error_message: err.message
                });
                showSummary('No se pudo enviar la consulta.', [
                    { message: 'Verificá tu conexión e intentá nuevamente. Si el problema persiste, podés escribirme por LinkedIn desde el pie de página.' }
                ]);
                btn.disabled = false;
                btn.removeAttribute('aria-busy');
                btn.textContent = originalText;
            }
        });
    }
});

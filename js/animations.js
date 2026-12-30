(function () {
    'use strict';

    const revealSelector = [
        'h1',
        '.section-title',
        '.product-card',
        '.sport-card',
        '.summary-card',
        '.cashier-card',
        '.finance-summary-card',
        '.checkout-card',
        '.address-card',
        '.hero-content',
        '.chart-card',
        '.promo-form-section',
        '.content-section'
    ].join(',');
    const dropdownSelector =
        '.notification-dropdown, .profile-dropdown, [data-anim-dropdown]';
    const dropdownTimers = new WeakMap();
    const revealIndexes = new WeakMap();
    const finalizingDropdowns = new WeakSet();
    const reducedMotion = window.matchMedia(
        '(prefers-reduced-motion: reduce)'
    );
    const interactionSelector = [
        'button',
        'input[type="button"]',
        'input[type="submit"]',
        'input[type="reset"]',
        'a.btn[href]',
        'a.nav-icon[href]',
        'a[role="button"][href]',
        'a[class*="button"][href]',
        'a[class*="btn"][href]'
    ].join(',');
    const arrowPattern = /[→➜➝›]/;
    let revealObserver;
    let cartBadge;
    let lastCartCount = null;
    let cartRequestPending = false;
    let cartRefreshRequested = false;
    let toastRegion;
    let modalBackdrop;
    let modalTitle;
    let modalMessage;
    let modalInput;
    let modalForm;
    let modalCancelButton;
    let modalSubmitButton;
    let activeModal;
    let validationNoticeTimer;
    let lastActionTarget = null;
    let lastActionAt = 0;
    const successFeedbackTimers = new WeakMap();
    let loadingOverlay;
    let loadingOverlayMessage;
    let loadingOverlayCount = 0;
    let loadingOverlayStartedAt = 0;
    let loadingOverlayCycle = 0;
    const loadingButtonStates = new WeakMap();
    const loadingSkeletonStates = new WeakMap();
    const modalQueue = [];
    const minimumLoadingDuration = 320;

    function findRevealGroup(element) {
        return element.closest(
            '.product-grid, .dashboard-content, .cashier-content, ' +
            '.finance-content, .content-area, .main-content, main, body'
        ) || document.body;
    }

    function revealElements(root) {
        if (!revealObserver) return;

        const elements = [];
        if (root.nodeType === Node.ELEMENT_NODE && root.matches(revealSelector)) {
            elements.push(root);
        }
        if (root.querySelectorAll) {
            elements.push(...root.querySelectorAll(revealSelector));
        }

        elements.forEach(element => {
            if (element.classList.contains('anim-reveal')) return;

            const group = findRevealGroup(element);
            const index = revealIndexes.get(group) || 0;
            revealIndexes.set(group, index + 1);
            element.style.setProperty(
                '--anim-reveal-delay',
                `${Math.min(index % 5, 4) * 65}ms`
            );
            element.classList.add('anim-reveal');
            revealObserver.observe(element);
        });
    }

    function getDropdownButton(dropdown) {
        if (!dropdown.id) return null;
        return Array.from(document.querySelectorAll('[aria-controls]'))
            .find(button => button.getAttribute('aria-controls') === dropdown.id) ||
            null;
    }

    function closeDropdown(dropdown) {
        if (dropdown.classList.contains('anim-dropdown-closing')) {
            return;
        }

        const oldTimer = dropdownTimers.get(dropdown);
        if (oldTimer) window.clearTimeout(oldTimer);

        dropdown.classList.remove('anim-dropdown-open');
        dropdown.classList.add('anim-dropdown-closing');

        const timer = window.setTimeout(() => {
            finalizingDropdowns.add(dropdown);
            dropdown.hidden = true;
            dropdown.classList.remove('anim-dropdown-closing');
            dropdownTimers.delete(dropdown);
        }, reducedMotion.matches ? 0 : 180);
        dropdownTimers.set(dropdown, timer);
    }

    function handleDropdownMutation(dropdown) {
        if (finalizingDropdowns.has(dropdown)) {
            finalizingDropdowns.delete(dropdown);
            return;
        }

        const button = getDropdownButton(dropdown);
        const open = button
            ? button.getAttribute('aria-expanded') === 'true'
            : !dropdown.hidden;
        const oldTimer = dropdownTimers.get(dropdown);

        if (open) {
            if (oldTimer) window.clearTimeout(oldTimer);
            dropdownTimers.delete(dropdown);
            dropdown.hidden = false;
            dropdown.classList.remove('anim-dropdown-closing');
            dropdown.classList.add('anim-dropdown-open');
            return;
        }

        closeDropdown(dropdown);
    }

    function initializeDropdowns() {
        document.querySelectorAll(dropdownSelector).forEach(dropdown => {
            if (!dropdown.hidden) {
                dropdown.classList.add('anim-dropdown-open');
            }
        });
    }

    function closeDropdownsOutside(event) {
        document.querySelectorAll(dropdownSelector).forEach(dropdown => {
            const button = getDropdownButton(dropdown);
            if (
                !dropdown.hidden &&
                !dropdown.contains(event.target) &&
                !(button && button.contains(event.target))
            ) {
                if (button) button.setAttribute('aria-expanded', 'false');
                closeDropdown(dropdown);
            }
        });
    }

    function ensureToastRegion() {
        if (toastRegion) return toastRegion;

        toastRegion = document.createElement('div');
        toastRegion.className = 'anim-toast-region';
        toastRegion.setAttribute('aria-live', 'polite');
        toastRegion.setAttribute('aria-atomic', 'false');
        document.body.appendChild(toastRegion);
        return toastRegion;
    }

    function wrapArrowIcons(control) {
        const walker = document.createTreeWalker(
            control,
            NodeFilter.SHOW_TEXT
        );
        const textNodes = [];
        let node;

        while ((node = walker.nextNode())) {
            if (
                node.parentElement &&
                node.parentElement.closest('.anim-arrow')
            ) {
                continue;
            }
            if (arrowPattern.test(node.nodeValue || '')) {
                textNodes.push(node);
            }
        }

        textNodes.forEach(textNode => {
            const fragment = document.createDocumentFragment();
            const parts = textNode.nodeValue.split(/([→➜➝›])/);

            parts.forEach(part => {
                if (!part) return;
                if (arrowPattern.test(part)) {
                    const arrow = document.createElement('span');
                    arrow.className = 'anim-arrow';
                    arrow.setAttribute('aria-hidden', 'true');
                    arrow.textContent = part;
                    fragment.appendChild(arrow);
                } else {
                    fragment.appendChild(document.createTextNode(part));
                }
            });

            textNode.parentNode.replaceChild(fragment, textNode);
        });

        if (textNodes.length) {
            control.classList.add('anim-arrow-host');
        }
    }

    function initializeButtonInteractions(root) {
        const controls = [];
        if (
            root instanceof Element &&
            (root.matches(interactionSelector) ||
                (root.matches('a[href]') && arrowPattern.test(root.textContent)))
        ) {
            controls.push(root);
        }

        if (root.querySelectorAll) {
            root.querySelectorAll(`${interactionSelector}, a[href]`)
                .forEach(control => {
                    if (
                        control.matches(interactionSelector) ||
                        arrowPattern.test(control.textContent)
                    ) {
                        controls.push(control);
                    }
                });
        }

        controls.forEach(control => {
            control.classList.add('anim-interaction-target');
            wrapArrowIcons(control);
        });
    }

    function showButtonSuccessFeedback(target) {
        const hasExplicitTarget = target instanceof Element;
        const button = hasExplicitTarget ? target : lastActionTarget;
        if (
            !button ||
            !button.isConnected ||
            (!hasExplicitTarget && Date.now() - lastActionAt > 12000)
        ) {
            return;
        }

        const oldTimer = successFeedbackTimers.get(button);
        if (oldTimer) window.clearTimeout(oldTimer);
        button.classList.remove('anim-action-success');
        void button.offsetWidth;
        button.classList.add('anim-action-success');

        successFeedbackTimers.set(button, window.setTimeout(() => {
            button.classList.remove('anim-action-success');
            successFeedbackTimers.delete(button);
        }, reducedMotion.matches ? 900 : 1100));
    }

    function handleInteractiveClick(event) {
        const target = event.target instanceof Element
            ? event.target
            : event.target.parentElement;
        const control = target && target.closest('.anim-interaction-target');
        if (
            !control ||
            control.matches(':disabled, [aria-disabled="true"]') ||
            (event.button !== 0 && event.detail !== 0)
        ) {
            return;
        }

        lastActionTarget = control;
        lastActionAt = Date.now();
        if (control instanceof HTMLInputElement) return;

        const rect = control.getBoundingClientRect();
        if (!rect.width || !rect.height) return;

        control.classList.add('anim-ripple-host');
        window.requestAnimationFrame(() => {
            if (!control.isConnected) return;
            const currentRect = control.getBoundingClientRect();
            if (!currentRect.width || !currentRect.height) return;

            const previousRipple = control.querySelector('.anim-ripple');
            if (previousRipple) previousRipple.remove();

            const diameter = Math.max(
                currentRect.width,
                currentRect.height
            ) * 2;
            const clickX = event.detail === 0
                ? currentRect.width / 2
                : event.clientX - currentRect.left;
            const clickY = event.detail === 0
                ? currentRect.height / 2
                : event.clientY - currentRect.top;
            const ripple = document.createElement('span');
            ripple.className = 'anim-ripple';
            ripple.setAttribute('aria-hidden', 'true');
            ripple.style.width = `${diameter}px`;
            ripple.style.height = `${diameter}px`;
            ripple.style.left = `${clickX - diameter / 2}px`;
            ripple.style.top = `${clickY - diameter / 2}px`;
            control.appendChild(ripple);

            ripple.addEventListener('animationend', () => ripple.remove(), {
                once: true
            });
            window.setTimeout(() => ripple.remove(), 700);
        });
    }

    function showToast(message, status, duration) {
        if (typeof message !== 'string' || !message.trim()) return;

        const allowedStatuses = ['success', 'error', 'warning', 'info'];
        const safeStatus = allowedStatuses.includes(status) ? status : 'info';
        if (safeStatus === 'success') showButtonSuccessFeedback();
        const lifetime = Number.isFinite(duration)
            ? Math.max(1000, Math.min(duration, 10000))
            : 3600;
        const toast = document.createElement('div');
        toast.className = 'anim-toast';
        toast.dataset.status = safeStatus;
        toast.setAttribute(
            'role',
            safeStatus === 'error' ? 'alert' : 'status'
        );
        toast.textContent = message;
        ensureToastRegion().appendChild(toast);

        window.requestAnimationFrame(() => {
            toast.classList.add('anim-toast-visible');
        });

        const hideTimer = window.setTimeout(() => {
            toast.classList.remove('anim-toast-visible');
            window.setTimeout(() => toast.remove(), reducedMotion.matches ? 0 : 240);
        }, lifetime);

        toast.addEventListener('click', () => {
            window.clearTimeout(hideTimer);
            toast.classList.remove('anim-toast-visible');
            window.setTimeout(() => toast.remove(), reducedMotion.matches ? 0 : 240);
        }, { once: true });
    }

    function onToastEvent(event) {
        const detail = event.detail || {};
        showToast(detail.message, detail.status, detail.duration);
    }

    function classifyToast(message) {
        const text = message.toLowerCase();
        if (
            /gagal|error|kesalahan|tidak ditemukan|tidak tersedia|tidak berhasil|belum berhasil/
                .test(text)
        ) {
            return 'error';
        }
        if (/wajib|tidak valid|pilih|melebihi|kurang|tidak boleh|belum/.test(text)) {
            return 'warning';
        }
        if (/berhasil|sukses|tersimpan|diperbarui|dihapus|dikirim/.test(text)) {
            return 'success';
        }
        return 'info';
    }

    function toast(message, options) {
        const text = message === null || message === undefined
            ? ''
            : String(message);
        const settings = typeof options === 'string'
            ? { status: options }
            : options || {};

        showToast(
            text,
            settings.status || classifyToast(text),
            settings.duration
        );
    }

    function ensureModal() {
        if (modalBackdrop) return;

        modalBackdrop = document.createElement('div');
        modalBackdrop.className = 'sportshop-modal-backdrop';
        modalBackdrop.hidden = true;

        const dialog = document.createElement('section');
        dialog.className = 'sportshop-modal';
        dialog.setAttribute('role', 'dialog');
        dialog.setAttribute('aria-modal', 'true');
        dialog.setAttribute('aria-labelledby', 'sportshopModalTitle');
        dialog.setAttribute('aria-describedby', 'sportshopModalMessage');
        dialog.tabIndex = -1;

        modalTitle = document.createElement('h2');
        modalTitle.id = 'sportshopModalTitle';

        modalMessage = document.createElement('p');
        modalMessage.id = 'sportshopModalMessage';
        modalMessage.className = 'sportshop-modal-message';

        modalForm = document.createElement('form');
        modalForm.noValidate = true;

        modalInput = document.createElement('input');
        modalInput.className = 'sportshop-modal-input';
        modalInput.type = 'text';
        modalInput.autocomplete = 'off';
        modalInput.setAttribute('aria-label', 'Jawaban');
        modalInput.hidden = true;

        const actions = document.createElement('div');
        actions.className = 'sportshop-modal-actions';

        modalCancelButton = document.createElement('button');
        modalCancelButton.className =
            'sportshop-modal-button sportshop-modal-cancel';
        modalCancelButton.type = 'button';
        modalCancelButton.textContent = 'Batal';

        modalSubmitButton = document.createElement('button');
        modalSubmitButton.className =
            'sportshop-modal-button sportshop-modal-submit';
        modalSubmitButton.type = 'submit';

        actions.append(modalCancelButton, modalSubmitButton);
        modalForm.append(modalInput, actions);
        dialog.append(modalTitle, modalMessage, modalForm);
        modalBackdrop.appendChild(dialog);
        document.body.appendChild(modalBackdrop);

        modalCancelButton.addEventListener('click', () => {
            finishModal(activeModal && activeModal.mode === 'prompt'
                ? null
                : false);
        });
        modalForm.addEventListener('submit', event => {
            event.preventDefault();
            finishModal(activeModal && activeModal.mode === 'prompt'
                ? modalInput.value
                : true);
        });
        modalBackdrop.addEventListener('click', event => {
            if (event.target !== modalBackdrop) return;
            finishModal(activeModal && activeModal.mode === 'prompt'
                ? null
                : false);
        });
        document.addEventListener('keydown', event => {
            if (!activeModal) return;

            if (event.key === 'Escape') {
                event.preventDefault();
                finishModal(activeModal.mode === 'prompt' ? null : false);
                return;
            }

            if (event.key !== 'Tab') return;
            const focusable = [
                ...(activeModal.mode === 'prompt' ? [modalInput] : []),
                modalCancelButton,
                modalSubmitButton
            ];
            const first = focusable[0];
            const last = focusable[focusable.length - 1];

            if (event.shiftKey && document.activeElement === first) {
                event.preventDefault();
                last.focus();
            } else if (!event.shiftKey && document.activeElement === last) {
                event.preventDefault();
                first.focus();
            }
        });
    }

    function finishModal(result) {
        if (!activeModal || activeModal.closing) return;
        const finishedModal = activeModal;
        finishedModal.closing = true;
        modalBackdrop.classList.remove('anim-modal-visible');

        window.setTimeout(() => {
            modalBackdrop.hidden = true;
            activeModal = null;
            finishedModal.resolve(result);
            if (
                finishedModal.previousFocus &&
                finishedModal.previousFocus.isConnected
            ) {
                finishedModal.previousFocus.focus();
            }
            showNextModal();
        }, reducedMotion.matches ? 0 : 180);
    }

    function showNextModal() {
        if (activeModal || modalQueue.length === 0) return;
        ensureModal();
        activeModal = modalQueue.shift();

        modalTitle.textContent = activeModal.title;
        modalMessage.textContent = activeModal.message;
        modalInput.hidden = activeModal.mode !== 'prompt';
        modalInput.value = activeModal.value;
        modalInput.placeholder = activeModal.placeholder;
        modalSubmitButton.textContent = activeModal.submitText;
        modalSubmitButton.classList.toggle(
            'anim-modal-danger',
            activeModal.danger
        );
        modalCancelButton.textContent = activeModal.cancelText;
        modalBackdrop.hidden = false;

        window.requestAnimationFrame(() => {
            if (!activeModal) return;
            modalBackdrop.classList.add('anim-modal-visible');
            if (activeModal.mode === 'prompt') {
                modalInput.focus();
                modalInput.select();
            } else {
                modalSubmitButton.focus();
            }
        });
    }

    function enqueueModal(settings) {
        return new Promise(resolve => {
            modalQueue.push({
                mode: settings.mode,
                title: settings.title,
                message: String(settings.message || ''),
                value: settings.value || '',
                placeholder: settings.placeholder || '',
                submitText: settings.submitText,
                cancelText: settings.cancelText || 'Batal',
                danger: settings.danger === true,
                previousFocus: document.activeElement,
                resolve
            });
            showNextModal();
        });
    }

    function confirmAction(message, options) {
        const settings = options || {};
        return enqueueModal({
            mode: 'confirm',
            title: settings.title || 'Konfirmasi tindakan',
            message,
            submitText: settings.confirmText || (
                settings.danger ? 'Ya, lanjutkan' : 'Lanjutkan'
            ),
            cancelText: settings.cancelText,
            danger: settings.danger
        });
    }

    function promptInput(message, initialValue) {
        const settings = typeof initialValue === 'string'
            ? { value: initialValue }
            : initialValue || {};
        return enqueueModal({
            mode: 'prompt',
            title: settings.title || 'Masukkan informasi',
            message,
            value: settings.value,
            placeholder: settings.placeholder,
            submitText: settings.submitText || 'Simpan',
            cancelText: settings.cancelText
        });
    }

    function setSkeleton(target, loading) {
        if (!(target instanceof Element)) return;

        if (loading) {
            const existing = loadingSkeletonStates.get(target);
            if (existing && existing.timer) {
                window.clearTimeout(existing.timer);
                existing.timer = null;
                existing.startedAt = performance.now();
            } else if (!existing) {
                loadingSkeletonStates.set(target, {
                    startedAt: performance.now(),
                    timer: null,
                    ariaBusy: target.getAttribute('aria-busy')
                });
            }
            target.classList.add('anim-skeleton');
            target.setAttribute('aria-busy', 'true');
            return;
        }

        const previous = loadingSkeletonStates.get(target);
        if (!previous) return;

        const remaining = Math.max(
            0,
            minimumLoadingDuration - (performance.now() - previous.startedAt)
        );
        if (remaining > 0) {
            if (previous.timer) return;
            previous.timer = window.setTimeout(
                () => clearSkeleton(target, previous),
                remaining
            );
            return;
        }

        clearSkeleton(target, previous);
    }

    function clearSkeleton(target, state) {
        if (loadingSkeletonStates.get(target) !== state) return;
        target.classList.remove('anim-skeleton');
        if (state.ariaBusy === null) {
            target.removeAttribute('aria-busy');
        } else {
            target.setAttribute('aria-busy', state.ariaBusy);
        }
        loadingSkeletonStates.delete(target);
    }

    function isLoadingPlaceholder(element) {
        if (
            !element.matches('p, h1, h2, h3, h4, span, strong, td, div') ||
            element.children.length > 0
        ) {
            return false;
        }
        return /^memuat(?:\b|\.{2,})/i.test(element.textContent.trim());
    }

    function refreshSkeletons(root) {
        if (!(root instanceof Element)) return;

        const elements = [];
        if (root.matches('p, h1, h2, h3, h4, span, strong, td, div')) {
            elements.push(root);
        }
        elements.push(...root.querySelectorAll(
            'p, h1, h2, h3, h4, span, strong, td, div'
        ));

        elements.forEach(element => {
            if (isLoadingPlaceholder(element)) {
                setSkeleton(element, true);
            } else if (loadingSkeletonStates.has(element)) {
                setSkeleton(element, false);
            }
        });
    }

    function updateImageLoading(image) {
        const hasSource = Boolean(
            image.getAttribute('src') || image.getAttribute('srcset')
        );
        image.classList.toggle(
            'anim-image-loading',
            hasSource && !image.complete
        );
    }

    function initializeImageLoading(root) {
        const images = [];
        if (root instanceof HTMLImageElement) images.push(root);
        if (root.querySelectorAll) images.push(...root.querySelectorAll('img'));

        images.forEach(image => {
            if (image.dataset.animImageObserved === 'true') return;
            image.dataset.animImageObserved = 'true';

            const finish = () => {
                image.classList.remove('anim-image-loading');
            };
            image.addEventListener('load', finish, { once: true });
            image.addEventListener('error', finish, { once: true });
            updateImageLoading(image);
        });
    }

    function setButtonLoading(button, label) {
        if (!(button instanceof HTMLButtonElement)) {
            return () => {};
        }

        const existing = loadingButtonStates.get(button);
        if (existing) return existing.finish;

        const state = {
            content: button.innerHTML,
            disabled: button.disabled,
            ariaBusy: button.getAttribute('aria-busy'),
            startedAt: performance.now(),
            finishPromise: null,
            finish: null
        };
        const spinner = document.createElement('span');
        spinner.className = 'anim-spinner';
        spinner.setAttribute('aria-hidden', 'true');

        const text = document.createElement('span');
        text.className = 'anim-button-loading-text';
        text.textContent = label ||
            button.getAttribute('data-loading-text') ||
            button.textContent.trim() ||
            'Memproses...';

        button.replaceChildren(spinner, text);
        button.disabled = true;
        button.setAttribute('aria-busy', 'true');
        button.dataset.animLoading = 'true';

        state.finish = () => {
            if (state.finishPromise) return state.finishPromise;

            const remaining = Math.max(
                0,
                minimumLoadingDuration - (performance.now() - state.startedAt)
            );
            state.finishPromise = new Promise(resolve => {
                window.setTimeout(() => {
                    if (button.contains(spinner)) {
                        button.innerHTML = state.content;
                        button.disabled = state.disabled;
                    }
                    if (state.ariaBusy === null) {
                        button.removeAttribute('aria-busy');
                    } else {
                        button.setAttribute('aria-busy', state.ariaBusy);
                    }
                    delete button.dataset.animLoading;
                    loadingButtonStates.delete(button);
                    resolve();
                }, remaining);
            });
            return state.finishPromise;
        };
        loadingButtonStates.set(button, state);
        return state.finish;
    }

    function ensureLoadingOverlay() {
        if (loadingOverlay) return;

        loadingOverlay = document.createElement('div');
        loadingOverlay.className = 'anim-loading-overlay';
        loadingOverlay.hidden = true;
        loadingOverlay.setAttribute('role', 'status');
        loadingOverlay.setAttribute('aria-live', 'polite');

        const panel = document.createElement('div');
        panel.className = 'anim-loading-panel';

        const spinner = document.createElement('span');
        spinner.className = 'anim-spinner anim-spinner-large';
        spinner.setAttribute('aria-hidden', 'true');

        loadingOverlayMessage = document.createElement('p');
        loadingOverlayMessage.className = 'anim-loading-message';
        panel.append(spinner, loadingOverlayMessage);
        loadingOverlay.appendChild(panel);
        document.body.appendChild(loadingOverlay);
    }

    function showLoadingOverlay(message) {
        ensureLoadingOverlay();
        if (loadingOverlayCount === 0) {
            loadingOverlayStartedAt = performance.now();
            loadingOverlayCycle += 1;
        }
        loadingOverlayCount += 1;
        loadingOverlayMessage.textContent = message || 'Sedang memproses...';
        loadingOverlay.hidden = false;
        window.requestAnimationFrame(() => {
            if (!loadingOverlay.hidden) {
                loadingOverlay.classList.add('anim-loading-visible');
            }
        });

        let finished = false;
        return () => {
            if (finished) return Promise.resolve();
            finished = true;
            loadingOverlayCount = Math.max(0, loadingOverlayCount - 1);
            if (loadingOverlayCount > 0) return Promise.resolve();

            const cycle = loadingOverlayCycle;
            const remaining = Math.max(
                0,
                minimumLoadingDuration -
                    (performance.now() - loadingOverlayStartedAt)
            );
            return new Promise(resolve => {
                window.setTimeout(() => {
                    if (
                        loadingOverlayCount > 0 ||
                        cycle !== loadingOverlayCycle
                    ) {
                        resolve();
                        return;
                    }

                    loadingOverlay.classList.remove('anim-loading-visible');
                    window.setTimeout(() => {
                        if (
                            loadingOverlayCount === 0 &&
                            cycle === loadingOverlayCycle
                        ) {
                            loadingOverlay.hidden = true;
                        }
                        resolve();
                    }, reducedMotion.matches ? 0 : 180);
                }, remaining);
            });
        };
    }

    function validationMessage(field) {
        const label = field.labels && field.labels.length
            ? field.labels[0].textContent.trim().replace(/[:*]\s*$/, '')
            : field.getAttribute('aria-label') ||
                field.getAttribute('placeholder') ||
                'Kolom ini';

        if (field.validity.valueMissing) {
            return `${label} wajib diisi.`;
        }
        if (field.validity.typeMismatch) {
            if (field.type === 'email') return `Masukkan alamat email yang valid.`;
            if (field.type === 'url') return `Masukkan URL yang valid.`;
        }
        if (field.validity.patternMismatch) {
            return `Format ${label.toLowerCase()} belum sesuai.`;
        }
        if (field.validity.tooShort) {
            return `${label} minimal ${field.minLength} karakter.`;
        }
        if (field.validity.tooLong) {
            return `${label} maksimal ${field.maxLength} karakter.`;
        }
        if (field.validity.rangeUnderflow) {
            return `${label} harus bernilai minimal ${field.min}.`;
        }
        if (field.validity.rangeOverflow) {
            return `${label} harus bernilai maksimal ${field.max}.`;
        }
        if (field.validity.stepMismatch || field.validity.badInput) {
            return `Periksa kembali nilai ${label.toLowerCase()}.`;
        }
        return `Periksa kembali ${label.toLowerCase()}.`;
    }

    function handleInvalidField(event) {
        event.preventDefault();
        if (validationNoticeTimer) return;

        const field = event.target;
        toast(validationMessage(field), 'warning');
        validationNoticeTimer = window.setTimeout(() => {
            validationNoticeTimer = null;
        }, 700);
    }

    function updateBadge(count, shouldPop) {
        if (!cartBadge) return;

        const safeCount = Number.isFinite(count) ? Math.max(0, count) : 0;
        cartBadge.textContent = safeCount > 99 ? '99+' : String(safeCount);
        cartBadge.setAttribute('aria-label', `${safeCount} item di keranjang`);
        cartBadge.hidden = safeCount === 0;

        if (shouldPop && safeCount > 0) {
            cartBadge.classList.remove('anim-cart-pop');
            void cartBadge.offsetWidth;
            cartBadge.classList.add('anim-cart-pop');
        }
    }

    async function refreshCartBadge() {
        if (!cartBadge) return;
        if (cartRequestPending) {
            cartRefreshRequested = true;
            return;
        }
        cartRequestPending = true;

        try {
            const script = document.querySelector(
                'script[src$="/js/animations.js"], script[src$="js/animations.js"]'
            );
            const apiUrl = script
                ? new URL('../api/keranjang/list.php', script.src)
                : new URL('../../api/keranjang/list.php', window.location.href);
            const response = await fetch(apiUrl, {
                credentials: 'same-origin',
                cache: 'no-store'
            });

            if (!response.ok) return;
            const result = await response.json();
            if (!result.sukses || !result.data || !Array.isArray(result.data.items)) {
                return;
            }

            const count = result.data.items.reduce((total, item) => {
                const quantity = Number(item.jumlah);
                return total + (Number.isFinite(quantity) && quantity > 0
                    ? quantity
                    : 0);
            }, 0);

            updateBadge(count, lastCartCount !== null && count > lastCartCount);
            lastCartCount = count;
        } catch (error) {
            console.error('Gagal memperbarui badge keranjang:', error);
        } finally {
            cartRequestPending = false;
            if (cartRefreshRequested) {
                cartRefreshRequested = false;
                refreshCartBadge();
            }
        }
    }

    function initializeCartBadge() {
        const cartLink = document.querySelector(
            '.nav-icon[href*="keranjang.html"]'
        );
        if (!cartLink) return;

        cartBadge = cartLink.querySelector('.anim-cart-badge');
        if (!cartBadge) {
            cartBadge = document.createElement('span');
            cartBadge.className = 'anim-cart-badge';
            cartBadge.hidden = true;
            cartBadge.setAttribute('aria-live', 'polite');
            cartLink.appendChild(cartBadge);
        }

        if (document.body.dataset.authenticated === 'false') {
            const authObserver = new MutationObserver(() => {
                if (document.body.dataset.authenticated !== 'true') return;
                authObserver.disconnect();
                refreshCartBadge();
            });
            authObserver.observe(document.body, {
                attributes: true,
                attributeFilter: ['data-authenticated']
            });
            return;
        }

        refreshCartBadge();
    }

    function isPlainInternalNavigation(event, link) {
        if (
            event.defaultPrevented ||
            event.button !== 0 ||
            event.metaKey ||
            event.ctrlKey ||
            event.shiftKey ||
            event.altKey ||
            link.hasAttribute('download') ||
            link.target ||
            link.hasAttribute('data-no-page-transition') ||
            link.getAttribute('rel') === 'external'
        ) {
            return false;
        }

        const destination = new URL(link.href, window.location.href);
        if (
            destination.origin !== window.location.origin ||
            !['http:', 'https:'].includes(destination.protocol) ||
            !/\.html?$/i.test(destination.pathname) ||
            (destination.pathname === window.location.pathname &&
                destination.search === window.location.search &&
                destination.hash)
        ) {
            return false;
        }

        return true;
    }

    function initializePageTransitions() {
        document.body.classList.add('anim-page-enter');
        window.setTimeout(() => {
            document.body.classList.remove('anim-page-enter');
        }, reducedMotion.matches ? 0 : 260);

        window.addEventListener('pageshow', event => {
            if (!event.persisted) return;
            document.body.classList.remove('anim-page-leaving');
            document.body.classList.add('anim-page-enter');
            window.setTimeout(() => {
                document.body.classList.remove('anim-page-enter');
            }, reducedMotion.matches ? 0 : 260);
        });

        document.addEventListener('click', event => {
            const target = event.target instanceof Element
                ? event.target
                : event.target.parentElement;
            const link = target && target.closest('a[href]');
            if (!link || !isPlainInternalNavigation(event, link)) return;

            event.preventDefault();
            document.body.classList.add('anim-page-leaving');
            window.setTimeout(() => {
                window.location.assign(link.href);
            }, reducedMotion.matches ? 0 : 110);
        });
    }

    function initialize() {
        document.body.classList.add('anim-ready');
        initializeButtonInteractions(document.body);
        document.addEventListener('click', handleInteractiveClick, true);

        if ('IntersectionObserver' in window && !reducedMotion.matches) {
            revealObserver = new IntersectionObserver(entries => {
                entries.forEach(entry => {
                    if (!entry.isIntersecting) return;
                    entry.target.classList.add('anim-revealed');
                    revealObserver.unobserve(entry.target);
                });
            }, {
                threshold: 0.12,
                rootMargin: '0px 0px -24px 0px'
            });
            revealElements(document.body);
        }

        const contentObserver = new MutationObserver(records => {
            records.forEach(record => {
                if (
                    record.type === 'attributes' &&
                    record.target instanceof HTMLImageElement
                ) {
                    updateImageLoading(record.target);
                }
                if (record.target instanceof Element) {
                    refreshSkeletons(record.target);
                    initializeButtonInteractions(record.target);
                } else if (record.target.parentElement) {
                    refreshSkeletons(record.target.parentElement);
                    initializeButtonInteractions(record.target.parentElement);
                }
                record.addedNodes.forEach(node => {
                    if (node.nodeType === Node.ELEMENT_NODE) {
                        revealElements(node);
                        refreshSkeletons(node);
                        initializeImageLoading(node);
                        initializeButtonInteractions(node);
                    }
                });
            });
        });
        refreshSkeletons(document.body);
        initializeImageLoading(document.body);
        contentObserver.observe(document.body, {
            childList: true,
            subtree: true,
            attributes: true,
            attributeFilter: ['src', 'srcset']
        });

        const dropdownObserver = new MutationObserver(records => {
            const changedDropdowns = new Set();
            records.forEach(record => {
                if (record.target.matches(dropdownSelector)) {
                    changedDropdowns.add(record.target);
                    return;
                }

                if (record.target.matches('[aria-controls]')) {
                    const controlledId =
                        record.target.getAttribute('aria-controls');
                    const dropdown = controlledId
                        ? document.getElementById(controlledId)
                        : null;
                    if (dropdown && dropdown.matches(dropdownSelector)) {
                        changedDropdowns.add(dropdown);
                    }
                }
            });
            changedDropdowns.forEach(handleDropdownMutation);
        });
        dropdownObserver.observe(document.body, {
            attributes: true,
            subtree: true,
            attributeFilter: ['hidden', 'aria-expanded']
        });

        initializeDropdowns();
        document.addEventListener('click', closeDropdownsOutside);
        document.addEventListener('keydown', event => {
            if (event.key !== 'Escape') return;
            document.querySelectorAll(dropdownSelector).forEach(dropdown => {
                const button = getDropdownButton(dropdown);
                if (button) button.setAttribute('aria-expanded', 'false');
                closeDropdown(dropdown);
            });
        });
        document.addEventListener('sportshop:toast', onToastEvent);
        document.addEventListener('sportshop:cart-updated', refreshCartBadge);
        document.addEventListener('invalid', handleInvalidField, true);
        window.addEventListener('pageshow', refreshCartBadge);
        initializeCartBadge();
        initializePageTransitions();
    }

    window.sportshopNotifications = Object.freeze({
        toast,
        confirm: confirmAction,
        prompt: promptInput
    });
    window.sportshopFeedback = Object.freeze({
        success: showButtonSuccessFeedback
    });
    window.sportshopLoading = Object.freeze({
        button: setButtonLoading,
        overlay: showLoadingOverlay,
        skeleton: setSkeleton
    });

    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', initialize, { once: true });
    } else {
        initialize();
    }
})();

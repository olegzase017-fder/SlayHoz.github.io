// ============================================
// СКРИПТЫ ДЛЯ ПОРТАЛА ЛЕСХОЗ
// ============================================

// Режим разработки (установите в false для продакшена)
const DEBUG = false;

// Утилита для debounce (задержка выполнения функции)
function debounce(func, wait) {
    let timeout;
    return function executedFunction(...args) {
        const later = () => {
            clearTimeout(timeout);
            func(...args);
        };
        clearTimeout(timeout);
        timeout = setTimeout(later, wait);
    };
}

// СИНХРОННАЯ ИНИЦИАЛИЗАЦИЯ ТЕМЫ (до загрузки DOM для предотвращения мерцания)
(function initThemeSync() {
    // Проверяем настройки внешнего вида (приоритет)
    const appearanceTheme = localStorage.getItem('appearanceTheme');
    if (appearanceTheme) {
        if (appearanceTheme === 'light') {
            document.documentElement.classList.add('day-mode');
            document.body.classList.add('day-mode');
        } else if (appearanceTheme === 'dark') {
            document.documentElement.classList.remove('day-mode');
            document.body.classList.remove('day-mode');
        }
        return;
    }
    
    // Загружаем сохраненную тему или используем темную по умолчанию
    const savedTheme = localStorage.getItem('theme') || 'dark';
    
    // Поддержка старого формата 'day' для обратной совместимости
    if (savedTheme === 'day' || savedTheme === 'light') {
        document.documentElement.classList.add('day-mode');
        document.body.classList.add('day-mode');
        // Обновляем на новый формат
        localStorage.setItem('theme', 'light');
        localStorage.setItem('appearanceTheme', 'light');
    } else {
        document.documentElement.classList.remove('day-mode');
        document.body.classList.remove('day-mode');
    }
})();

// Проверка авторизации: доступ к функциям сайта только после входа или регистрации
(function checkAuthGuard() {
    try {
        var href = (window.location.href || '').toLowerCase();
        var pathname = (window.location.pathname || '').toLowerCase();
        var path = href || pathname;
        var isLoginPage = path.indexOf('login.html') >= 0;
        var isRegisterPage = path.indexOf('register.html') >= 0;
        var isAuthPage = isLoginPage || isRegisterPage;
        var isLoggedIn = localStorage.getItem('isLoggedIn') === 'true';
        if (isAuthPage) {
            if (isLoggedIn) {
                var returnParam = '';
                try {
                    returnParam = (new URLSearchParams(window.location.search).get('return')) || '';
                } catch (e) {}
                var target = returnParam ? decodeURIComponent(returnParam) : 'index.html';
                if (target && target.indexOf('login.html') < 0 && target.indexOf('register.html') < 0) {
                    window.location.replace(target);
                } else {
                    window.location.replace('index.html');
                }
            }
            return;
        }
        if (!isLoggedIn) {
            var returnUrl = encodeURIComponent(window.location.href || 'index.html');
            window.location.replace('register.html?return=' + returnUrl);
        }
    } catch (err) {
        if (typeof DEBUG !== 'undefined' && DEBUG) { console.warn('Auth guard:', err); }
    }
})();

// Инициализация при загрузке страницы
document.addEventListener('DOMContentLoaded', function() {
    validateSupabaseAuthOnLoad();
    initSupabaseSession();
    initTheme();
    initNavigation();
    initNavbarBeta();
    initActiveFilters();
    initForms();
    initModals();
    initMobileMenu();
    initParallax();
    initLearningButton();
    initProfile();
    initUserAccount();
    
    // Инициализация пузырей статистики (если есть на странице)
    if (document.querySelector('.bubble-charts')) {
        initBubbleStats();
        loadBubbleDataFromStorage();
    }
    
    // Инициализация настроек внешнего вида
    initAppearanceSettings();
    
    // Инициализация обработчиков для элементов с inline onclick (лучшая практика)
    initInlineEventHandlers();
    
    // Инициализация карусели с эффектом стопки
    if (document.getElementById('stackCarousel')) {
        initStackCarousel();
    }
    
    // Инициализация календаря графика смен
    if (document.getElementById('calendarGrid')) {
        initScheduleCalendar();
    }
    
    // Инициализация раздела «Отчеты»
    if (document.getElementById('createReportBtn')) {
        initReportsPage();
    }

    if (document.getElementById('employeesRegistryPage')) {
        initRegistryEmployees();
    }

    if (document.getElementById('equipmentRegistryPage')) {
        initRegistryEquipment();
    }

    if (document.getElementById('plotsRegistryPage')) {
        initRegistryPlots();
    }

    if (document.getElementById('projectsRegistryPage')) {
        initRegistryProjects();
    }

    if (document.getElementById('databasePage')) {
        initDatabasePage();
    }

    if (document.getElementById('documentsPage')) {
        initDocumentsPage();
    }
    // График выполнения задач по месяцам (создание/редактирование)
    if (document.getElementById('taskChartContainer')) {
        initTaskCompletionChart();
    }

    initSiteContentFromSupabase();
    if (document.getElementById('coursesGrid')) {
        applyCourseProgressToAllCards();
        renderCoursesFromDb();
    }
    if (document.getElementById('courseDetailCard')) initCourseDetailPage();
    if (document.getElementById('courseLessonPage')) initCourseLessonPage();
});

window.addEventListener('pageshow', function() {
    if (document.getElementById('coursesGrid')) {
        applyCourseProgressToAllCards();
        renderCoursesFromDb();
    }
    if (document.getElementById('courseDetailCard')) initCourseDetailPage();
});

// Инициализация кнопок интерактивных инструкций
function initLearningButton() {
    // Обработчик для всех кнопок интерактивных инструкций
    const interactiveButtons = document.querySelectorAll('.interactive-btn');
    
    interactiveButtons.forEach(button => {
        // Проверяем, что это ссылка и у неё есть href
        if (button.tagName === 'A') {
            const url = button.getAttribute('href');
            
            if (!url) return;
            
            // Убеждаемся, что ссылка открывается в новой вкладке
            button.setAttribute('target', '_blank');
            button.setAttribute('rel', 'noopener noreferrer');
            
            // Добавляем явный обработчик клика для гарантии работы
            button.addEventListener('click', function(e) {
                // Открываем ссылку программно для гарантии
                e.preventDefault();
                e.stopPropagation();
                window.open(url, '_blank', 'noopener,noreferrer');
                return false;
            });
        }
    });
}

// ===== НАВИГАЦИЯ =====
function initNavigation() {
    // Подсветка активной ссылки в навигации
    const currentPage = window.location.pathname.split('/').pop() || 'index.html';
    const navLinks = document.querySelectorAll('.nav-link');
    
    navLinks.forEach(link => {
        const linkPage = link.getAttribute('href');
        if (linkPage === currentPage || 
            (currentPage === '' && linkPage === 'index.html')) {
            link.classList.add('active');
        } else {
            link.classList.remove('active');
        }
    });
}

function initNavbarBeta() {
    var content = document.querySelector('.navbar .navbar-content');
    if (!content || content.querySelector('.navbar-beta')) return;

    var modal = document.getElementById('betaInfoModal');
    if (!modal) {
        modal = document.createElement('div');
        modal.id = 'betaInfoModal';
        modal.className = 'modal modal--macos';
        modal.setAttribute('role', 'dialog');
        modal.setAttribute('aria-modal', 'true');
        modal.setAttribute('aria-labelledby', 'betaInfoTitle');
        modal.setAttribute('aria-hidden', 'true');
        modal.innerHTML =
            '<div class="modal-content beta-info-modal">' +
                '<button type="button" class="modal-close day-info-close" id="betaInfoClose" aria-label="Закрыть">&times;</button>' +
                '<div class="beta-info-badge-wrap">' +
                    '<span class="beta-info-badge">DEMO</span>' +
                '</div>' +
                '<h2 id="betaInfoTitle" class="mb-sm">ЛесХоз — демо-версия</h2>' +
                '<p class="text-secondary mb-md">Портал в активной разработке. Профиль, курсы и реестры уже работают с базой данных Supabase.</p>' +
                '<ul class="beta-info-list mb-lg">' +
                    '<li>Учебный центр, реестры и интерактивные карточки — в тестировании</li>' +
                    '<li>Профиль и фото сохраняются в Supabase (таблица profiles и Storage)</li>' +
                    '<li>Для входа нужен аккаунт, зарегистрированный на портале</li>' +
                    '<li>Возможны доработки интерфейса и отдельных разделов</li>' +
                '</ul>' +
                '<p class="text-caption mb-lg">Версия интерфейса: <strong>1.0 demo</strong> · июнь 2026</p>' +
                '<div class="flex gap-sm flex-wrap">' +
                    '<button type="button" class="btn btn-primary" id="betaInfoOk">Понятно</button>' +
                    '<button type="button" class="btn btn-secondary" id="betaInfoFeedback">Сообщить об ошибке</button>' +
                '</div>' +
            '</div>';
        document.body.appendChild(modal);
        bindMacModal(modal, ['#betaInfoClose', '#betaInfoOk']);
        document.getElementById('betaInfoFeedback').addEventListener('click', function() {
            closeMacModal(modal);
            if (typeof showNotification === 'function') {
                showNotification('Спасибо! Форма обратной связи скоро будет доступна.', 'info');
            }
        });
        document.addEventListener('keydown', function(e) {
            if (e.key === 'Escape' && modal.classList.contains('is-open')) closeMacModal(modal);
        });
    }

    var beta = document.createElement('button');
    beta.type = 'button';
    beta.className = 'navbar-beta';
    beta.textContent = 'DEMO';
    beta.setAttribute('aria-label', 'О демо-версии портала');
    beta.setAttribute('aria-haspopup', 'dialog');
    beta.addEventListener('click', function() {
        openMacModal(modal, beta);
    });
    content.appendChild(beta);
}

// ===== ФИЛЬТРЫ =====
function initActiveFilters() {
    const filterButtons = document.querySelectorAll('.btn-ghost');
    
    filterButtons.forEach(button => {
        button.addEventListener('click', function() {
            // Убираем активный класс у всех кнопок в той же группе
            const parent = this.closest('.card, .navbar-content');
            if (parent) {
                const siblings = parent.querySelectorAll('.btn-ghost');
                siblings.forEach(btn => btn.classList.remove('active-filter'));
            }
            // Добавляем активный класс текущей кнопке
            this.classList.add('active-filter');
        });
    });
}

// ===== МОДАЛЬНЫЕ ОКНА =====
function initModals() {
    // Закрытие модального окна при клике вне его
    window.addEventListener('click', function(event) {
        const modals = document.querySelectorAll('.modal');
        modals.forEach(modal => {
            if (event.target === modal) {
                modal.style.display = 'none';
            }
        });
    });
}

// Открытие модального окна создания задачи
function openTaskModal() {
    const modal = document.getElementById('taskModal');
    if (modal) {
        modal.style.display = 'flex';
        document.body.style.overflow = 'hidden';
    }
}

// Закрытие модального окна создания задачи
function closeTaskModal() {
    const modal = document.getElementById('taskModal');
    if (modal) {
        modal.style.display = 'none';
        document.body.style.overflow = 'auto';
    }
}

// ===== ФОРМЫ =====
// API для сохранения данных в JSON-файлы (server.js)
var API_BASE = (typeof window !== 'undefined' && window.API_BASE_URL) || 'http://localhost:3000';

function submitFormToAPI(formData, formType) {
    var type = formType || 'order';
    if (typeof window.LeshozDB !== 'undefined' && LeshozDB.isEnabled()) {
        return LeshozDB.submitForm(formData, type).then(function(d) {
            return { ok: true, data: d, source: 'supabase' };
        }).catch(function(err) {
            console.warn('Supabase submit:', err && err.message ? err.message : err);
            if (type === 'schedule' || type === 'report') {
                return Promise.reject(err || new Error('Не удалось сохранить в Supabase'));
            }
            return submitFormToAPIFallback(formData, type);
        });
    }
    return submitFormToAPIFallback(formData, type);
}

function submitFormToAPIFallback(formData, formType) {
    var payload = Object.assign({ formType: formType || 'order' }, formData);
    return fetch(API_BASE + '/api/submit', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload)
    }).then(function(r) { return r.json().then(function(d) { return { ok: r.ok, data: d }; }); });
}

function collectFormData(form) {
    var data = {};
    var els = form.querySelectorAll('input, select, textarea');
    els.forEach(function(el) {
        var key = el.name || el.id;
        if (key && el.type !== 'submit' && el.type !== 'button') {
            data[key] = el.value || '';
        }
    });
    return data;
}

var REGISTRY_FORM_IDS = {
    employeeAddForm: true,
    equipmentAddForm: true,
    plotAddForm: true,
    projectAddForm: true,
    loginForm: true,
    registerForm: true,
    requestChangeForm: true,
    createReportForm: true
};

function initForms() {
    var forms = document.querySelectorAll('form');
    forms.forEach(function(form) {
        if (REGISTRY_FORM_IDS[form.id]) return;
        form.addEventListener('submit', function(e) {
            e.preventDefault();
            var data = collectFormData(this);
            var formType = this.getAttribute('data-form-type') || 'order';
            submitFormToAPI(data, formType).then(function(result) {
                if (result.ok) {
                    showNotification('Данные успешно сохранены', 'success');
                } else if (result.data && result.data.message) {
                    showNotification(result.data.message, 'error');
                } else {
                    showNotification('Данные успешно сохранены', 'success');
                }
            }).catch(function() {
                showNotification('Данные успешно сохранены', 'success');
            });
            var modal = this.closest('.modal');
            if (modal && typeof closeTaskModal === 'function') closeTaskModal();
        });
    });
}

// ===== УВЕДОМЛЕНИЯ =====
function showNotification(message, type = 'info') {
    // Создаем элемент уведомления
    const notification = document.createElement('div');
    notification.className = `notification notification-${type}`;
    notification.textContent = message;
    notification.style.cssText = `
        position: fixed;
        top: 100px;
        right: 32px;
        background: var(--color-forest-deep);
        color: white;
        padding: 16px 24px;
        border-radius: var(--radius-md);
        box-shadow: var(--shadow-lg);
        z-index: 10000;
        animation: slideIn 0.3s ease-out;
    `;
    
    document.body.appendChild(notification);
    
    // Удаляем уведомление через 3 секунды
    setTimeout(() => {
        notification.style.animation = 'slideOut 0.3s ease-out';
        setTimeout(() => {
            notification.remove();
        }, 300);
    }, 3000);
}

// ===== ПЛАВНАЯ ПРОКРУТКА =====
document.querySelectorAll('a[href^="#"]').forEach(anchor => {
    anchor.addEventListener('click', function(e) {
        const href = this.getAttribute('href');
        if (!href || href === '#') return;
        const target = document.querySelector(href);
        if (!target) return;
        e.preventDefault();
        target.scrollIntoView({
            behavior: 'smooth',
            block: 'start'
        });
    });
});

// ===== АНИМАЦИИ ПРИ ПРОКРУТКЕ =====
const observerOptions = {
    threshold: 0.1,
    rootMargin: '0px 0px -50px 0px'
};

const observer = new IntersectionObserver(function(entries) {
    entries.forEach(entry => {
        if (entry.isIntersecting) {
            entry.target.classList.add('fade-in');
        }
    });
}, observerOptions);

// Наблюдаем за элементами с классом для анимации
document.querySelectorAll('.card, .section').forEach(el => {
    observer.observe(el);
});

// ===== ПОИСК =====
function initSearch() {
    const searchInputs = document.querySelectorAll('input[type="text"][placeholder*="Поиск"]');
    
    searchInputs.forEach(input => {
        input.addEventListener('input', function() {
            const searchTerm = this.value.toLowerCase();
            // Здесь можно добавить логику поиска
            // Логирование только в режиме разработки
            if (typeof DEBUG !== 'undefined' && DEBUG) {
                console.log('Поиск:', searchTerm);
            }
        });
    });
}

// Инициализируем поиск
initSearch();

// Подставляем поисковый запрос из URL (при переходе с главной страницы)
(function fillSearchFromUrl() {
    try {
        var q = new URLSearchParams(window.location.search).get('q');
        if (q && document.getElementById('kbSearchInput')) {
            document.getElementById('kbSearchInput').value = q;
        }
    } catch (e) {}
})();

// ===== ЭКСПОРТ ДАННЫХ =====
function exportToPDF() {
    showNotification('Генерация PDF...', 'info');
    // Здесь можно добавить логику экспорта в PDF
}

function exportToExcel() {
    showNotification('Экспорт в Excel...', 'info');
    // Здесь можно добавить логику экспорта в Excel
}

// ===== МОБИЛЬНОЕ МЕНЮ =====
function toggleMobileMenu() {
    const navMenu = document.getElementById('navMenu');
    if (!navMenu) return;
    
    const isActive = navMenu.classList.contains('active');
    const overlay = document.querySelector('.mobile-menu-overlay');
    
    if (isActive) {
        // Закрываем меню
        navMenu.classList.remove('active');
        if (overlay) {
            overlay.style.opacity = '0';
            overlay.style.pointerEvents = 'none';
        }
        document.body.style.overflow = '';
    } else {
        // Открываем меню
        navMenu.classList.add('active');
        if (overlay) {
            overlay.style.opacity = '1';
            overlay.style.pointerEvents = 'auto';
        }
        document.body.style.overflow = 'hidden';
    }
}

// Переключение выпадающего меню навигации справа
function toggleNavDropdown() {
    const dropdown = document.getElementById('navDropdown');
    if (dropdown) {
        dropdown.classList.toggle('active');
    }
}

// Закрытие выпадающего меню при клике вне его
document.addEventListener('click', function(event) {
    const dropdown = document.getElementById('navDropdown');
    const toggleBtn = document.querySelector('.nav-menu-toggle-btn');
    
    if (dropdown && toggleBtn && !dropdown.contains(event.target) && !toggleBtn.contains(event.target)) {
        dropdown.classList.remove('active');
    }
});

function initMobileMenu() {
    const navMenu = document.getElementById('navMenu');
    const toggle = document.querySelector('.mobile-menu-toggle');
    
    if (!navMenu) return;
    
    // Создаем элемент затемнения фона
    let overlay = document.createElement('div');
    overlay.className = 'mobile-menu-overlay';
    overlay.style.cssText = `
        position: fixed;
        top: 0;
        left: 0;
        width: 100vw;
        height: 100vh;
        background: rgba(0, 0, 0, 0.6);
        z-index: 998;
        opacity: 0;
        pointer-events: none;
        transition: opacity 0.3s ease;
    `;
    document.body.appendChild(overlay);
    
    // Закрытие меню при клике на затемнение
    overlay.addEventListener('click', function() {
        navMenu.classList.remove('active');
        overlay.style.opacity = '0';
        overlay.style.pointerEvents = 'none';
        document.body.style.overflow = '';
    });
    
    // Закрытие меню при клике вне меню
    document.addEventListener('click', function(event) {
        if (navMenu && toggle && 
            navMenu.classList.contains('active') &&
            !navMenu.contains(event.target) && 
            !toggle.contains(event.target) &&
            event.target !== overlay) {
            navMenu.classList.remove('active');
            overlay.style.opacity = '0';
            overlay.style.pointerEvents = 'none';
            document.body.style.overflow = '';
        }
    });
    
    // Закрытие меню при нажатии Escape
    document.addEventListener('keydown', function(event) {
        if (event.key === 'Escape' && navMenu.classList.contains('active')) {
            navMenu.classList.remove('active');
            overlay.style.opacity = '0';
            overlay.style.pointerEvents = 'none';
            document.body.style.overflow = '';
        }
    });
    
    // Обновление состояния затемнения при изменении класса меню
    const observer = new MutationObserver(function(mutations) {
        mutations.forEach(function(mutation) {
            if (mutation.type === 'attributes' && mutation.attributeName === 'class') {
                if (navMenu.classList.contains('active')) {
                    document.body.style.overflow = 'hidden';
                    overlay.style.opacity = '1';
                    overlay.style.pointerEvents = 'auto';
                } else {
                    document.body.style.overflow = '';
                    overlay.style.opacity = '0';
                    overlay.style.pointerEvents = 'none';
                }
            }
        });
    });
    
    observer.observe(navMenu, {
        attributes: true,
        attributeFilter: ['class']
    });
}

// ===== ПЕРЕКЛЮЧЕНИЕ ТЕМЫ =====
function toggleTheme() {
    const body = document.body;
    const isDayMode = body.classList.contains('day-mode');
    
    let newTheme;
    const html = document.documentElement;
    if (isDayMode) {
        newTheme = 'dark';
        html.classList.remove('day-mode');
        body.classList.remove('day-mode');
    } else {
        newTheme = 'light';
        html.classList.add('day-mode');
        body.classList.add('day-mode');
    }
    
    // Сохраняем в localStorage (унифицированное значение)
    localStorage.setItem('theme', newTheme);
    localStorage.setItem('appearanceTheme', newTheme);
    
    // Синхронизируем с настройками внешнего вида
    const themeSelect = document.getElementById('themeSelect');
    if (themeSelect) {
        themeSelect.value = newTheme;
    }
    
    // Анимация переключения
    const toggle = document.getElementById('themeToggle');
    if (toggle) {
        toggle.style.transform = 'scale(0.9)';
        setTimeout(() => {
            toggle.style.transform = '';
        }, 150);
    }
    
    // Обновляем aria-label для доступности
    updateThemeToggleLabel(newTheme);
}

function initTheme() {
    // Проверяем настройки внешнего вида (приоритет)
    const appearanceTheme = localStorage.getItem('appearanceTheme');
    if (appearanceTheme) {
        applyTheme(appearanceTheme);
        return;
    }
    
    // Загружаем сохраненную тему или используем темную по умолчанию
    let savedTheme = localStorage.getItem('theme') || 'dark';
    
    // Поддержка старого формата 'day' для обратной совместимости
    if (savedTheme === 'day') {
        savedTheme = 'light';
        // Обновляем на новый формат
        localStorage.setItem('theme', 'light');
        localStorage.setItem('appearanceTheme', 'light');
    }
    
    // Применяем тему через единую функцию
    applyTheme(savedTheme);
}

// Обновить aria-label переключателя темы
function updateThemeToggleLabel(theme) {
    const themeToggle = document.getElementById('themeToggle');
    if (themeToggle) {
        if (theme === 'light') {
            themeToggle.setAttribute('aria-label', 'Переключить на темную тему');
        } else {
            themeToggle.setAttribute('aria-label', 'Переключить на светлую тему');
        }
    }
}

// ===== PARALLAX ЭФФЕКТ ДЛЯ ФОНА =====
function initParallax() {
    const body = document.body;
    let mouseX = 0;
    let mouseY = 0;
    let targetX = 0;
    let targetY = 0;
    
    // Используем debounce для оптимизации производительности
    const handleMouseMove = debounce((e) => {
        mouseX = e.clientX;
        mouseY = e.clientY;
        
        // Вычисляем смещение относительно центра экрана
        const centerX = window.innerWidth / 2;
        const centerY = window.innerHeight / 2;
        
        targetX = (mouseX - centerX) / centerX * 20; // Максимальное смещение 20px
        targetY = (mouseY - centerY) / centerY * 20;
    }, 16); // ~60 FPS
    
    document.addEventListener('mousemove', handleMouseMove, { passive: true });
    
    // Плавная анимация движения фона
    function animateParallax() {
        const currentX = parseFloat(body.style.getPropertyValue('--parallax-x') || 0);
        const currentY = parseFloat(body.style.getPropertyValue('--parallax-y') || 0);
        
        const newX = currentX + (targetX - currentX) * 0.05;
        const newY = currentY + (targetY - currentY) * 0.05;
        
        body.style.setProperty('--parallax-x', `${newX}px`);
        body.style.setProperty('--parallax-y', `${newY}px`);
        
        // Применяем трансформацию к псевдоэлементу ::before
        const beforeElement = window.getComputedStyle(body, '::before');
        if (body.querySelector('.parallax-bg')) {
            const parallaxBg = body.querySelector('.parallax-bg');
            parallaxBg.style.transform = `translate(${newX}px, ${newY}px)`;
        } else {
            // Используем CSS переменные для трансформации
            body.style.setProperty('--bg-transform-x', newX + 'px');
            body.style.setProperty('--bg-transform-y', newY + 'px');
        }
        
        requestAnimationFrame(animateParallax);
    }
    
    animateParallax();
}

// Обновляем CSS для использования переменных трансформации
const style = document.createElement('style');
style.textContent = `
    body::before {
        transform: translate(calc(var(--parallax-x, 0px) * 0.5), calc(var(--parallax-y, 0px) * 0.5));
    }
`;
document.head.appendChild(style);

// ===== УЧЕБНЫЙ ЦЕНТР - ИНТЕРАКТИВНЫЕ ЭФФЕКТЫ =====

function initLearningCenter() {
    const courseCards = document.querySelectorAll('.course-card');
    const searchInput = document.getElementById('learningSearch');
    const filterButtons = document.querySelectorAll('#learningFilterButtons [data-filter]');
    const emptyState = document.getElementById('coursesEmptyState');
    var activeFilter = 'all';

    function applyCourseFilters() {
        var query = searchInput ? searchInput.value.trim().toLowerCase() : '';
        var visible = 0;
        courseCards.forEach(function(card) {
            var category = card.getAttribute('data-category') || '';
            var text = (card.getAttribute('data-search') || card.textContent).toLowerCase();
            var matchCategory = activeFilter === 'all' || category === activeFilter;
            var matchSearch = !query || text.indexOf(query) >= 0;
            var show = matchCategory && matchSearch;
            card.classList.toggle('course-card-hidden', !show);
            if (show) visible++;
        });
        if (emptyState) {
            emptyState.style.display = visible === 0 ? 'block' : 'none';
        }
    }

    if (searchInput) {
        searchInput.addEventListener('input', applyCourseFilters);
    }

    filterButtons.forEach(function(btn) {
        btn.addEventListener('click', function() {
            filterButtons.forEach(function(b) { b.classList.remove('active-filter'); });
            this.classList.add('active-filter');
            activeFilter = this.getAttribute('data-filter') || 'all';
            applyCourseFilters();
        });
    });

    courseCards.forEach(card => {
        var url = card.getAttribute('href');
        if (url && url !== '#') {
            card.addEventListener('click', function(e) {
                if (e.defaultPrevented) return;
                if (e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
                window.location.assign(url);
            });
        }

        // Эффект подтаивания при наведении
        card.addEventListener('mouseenter', function() {
            this.style.transition = 'all 0.4s cubic-bezier(0.34, 1.56, 0.64, 1)';
        });
        
        card.addEventListener('mouseleave', function() {
            this.style.transition = 'all 0.3s ease';
        });
        
        // Параллакс эффект для карточки при движении мыши (с debounce для производительности)
        const handleCardMouseMove = debounce(function(e) {
            const rect = this.getBoundingClientRect();
            const x = e.clientX - rect.left;
            const y = e.clientY - rect.top;
            
            const centerX = rect.width / 2;
            const centerY = rect.height / 2;
            
            const moveX = (x - centerX) / centerX * 5;
            const moveY = (y - centerY) / centerY * 5;
            
            // Легкое смещение внутренних элементов
            const icon = this.querySelector('.course-icon');
            if (icon) {
                icon.style.transform = `translate(${moveX}px, ${moveY}px) scale(1.05)`;
            }
        }, 16); // ~60 FPS
        
        card.addEventListener('mousemove', handleCardMouseMove, { passive: true });
        
        card.addEventListener('mouseleave', function() {
            const icon = this.querySelector('.course-icon');
            if (icon) {
                icon.style.transform = '';
            }
        });
    });
    
    // Анимация появления карточек при загрузке
    const observer = new IntersectionObserver((entries) => {
        entries.forEach((entry, index) => {
            if (entry.isIntersecting) {
                setTimeout(() => {
                    entry.target.style.opacity = '0';
                    entry.target.style.transform = 'translateY(30px) scale(0.95)';
                    entry.target.style.transition = 'all 0.6s cubic-bezier(0.34, 1.56, 0.64, 1)';
                    
                    requestAnimationFrame(() => {
                        entry.target.style.opacity = '1';
                        entry.target.style.transform = 'translateY(0) scale(1)';
                    });
                }, index * 100);
                
                observer.unobserve(entry.target);
            }
        });
    }, {
        threshold: 0.1,
        rootMargin: '0px 0px -50px 0px'
    });
    
    courseCards.forEach(card => {
        observer.observe(card);
    });
}

// Инициализация при загрузке страницы учебного центра
if (document.querySelector('.learning-courses')) {
    document.addEventListener('DOMContentLoaded', function() {
        initLearningCenter();
    });
}

// ===== СТРАНИЦА «БАЗА ДАННЫХ» =====

function getSupabaseDashboardUrl() {
    var cfg = window.SUPABASE_CONFIG || {};
    if (cfg.dashboardUrl) return cfg.dashboardUrl;
    var url = cfg.url || '';
    var match = url.match(/https:\/\/([^.]+)\.supabase\.co/);
    if (match) return 'https://supabase.com/dashboard/project/' + match[1] + '/editor';
    return 'https://supabase.com/dashboard';
}

function initDatabasePage() {
    var statusText = document.getElementById('dbStatusText');
    var statusBadge = document.getElementById('dbStatusBadge');
    var refreshBtn = document.getElementById('dbRefreshBtn');
    var goBtn = document.getElementById('dbGoBtn');
    var keySetup = document.getElementById('dbKeySetup');
    var keyInput = document.getElementById('dbAnonKeyInput');
    var saveKeyBtn = document.getElementById('dbSaveKeyBtn');

    if (goBtn) goBtn.href = getSupabaseDashboardUrl();

    function showKeySetup(show) {
        if (keySetup) keySetup.style.display = show ? 'block' : 'none';
    }

    function setLocalMode(message) {
        showKeySetup(!(typeof window.LeshozDB !== 'undefined' && LeshozDB.isEnabled()));
        if (statusText) {
            statusText.textContent = message || 'Нужен anon key. Вставьте ключ ниже или укажите SUPABASE_ANON_KEY в .env';
        }
        if (statusBadge) {
            statusBadge.textContent = 'Не подключено';
            statusBadge.className = 'badge badge-warning';
        }
    }

    function loadFromSupabase() {
        showKeySetup(false);
        if (statusText) statusText.textContent = 'Загрузка из Supabase...';
        if (statusBadge) {
            statusBadge.textContent = 'Подключение';
            statusBadge.className = 'badge badge-warning';
        }
        LeshozDB.fetchEmployees().then(function() {
            if (statusText) {
                statusText.textContent = 'Подключено к afnhrintqkdgcnlqwvtn. Данные с сайта сохраняются в БД автоматически.';
            }
            if (statusBadge) {
                statusBadge.textContent = 'Supabase';
                statusBadge.className = 'badge badge-success';
            }
            if (goBtn) goBtn.href = getSupabaseDashboardUrl();
        }).catch(function(err) {
            var msg = 'Ошибка подключения. Проверьте anon key и SQL-миграции.';
            if (err && (err.code === '42501' || (err.message && err.message.indexOf('row-level security') >= 0))) {
                msg = 'Нет прав доступа к таблицам. Выполните 003_fix_anon_access.sql в Supabase SQL Editor.';
            } else if (err && err.message) {
                msg = err.message;
            }
            if (statusText) statusText.textContent = msg;
            if (statusBadge) {
                statusBadge.textContent = 'Ошибка';
                statusBadge.className = 'badge badge-warning';
            }
            showKeySetup(false);
        });
    }

    function refresh() {
        if (goBtn) goBtn.href = getSupabaseDashboardUrl();
        if (typeof window.LeshozDB !== 'undefined' && LeshozDB.isEnabled()) {
            loadFromSupabase();
        } else {
            setLocalMode();
        }
    }

    if (saveKeyBtn && keyInput) {
        saveKeyBtn.addEventListener('click', function() {
            var key = keyInput.value.trim();
            if (!key) {
                if (typeof showNotification === 'function') showNotification('Вставьте anon key', 'error');
                return;
            }
            if (LeshozDB.setAnonKey(key)) {
                LeshozDB.reinit();
                keyInput.value = '';
                if (typeof showNotification === 'function') showNotification('Ключ сохранён, подключаемся...', 'success');
                refresh();
            }
        });
    }

    var migrateBtn = document.getElementById('dbMigrateBtn');
    if (migrateBtn) {
        migrateBtn.addEventListener('click', function() {
            if (typeof window.LeshozDB === 'undefined' || !LeshozDB.isEnabled()) {
                if (typeof showNotification === 'function') showNotification('Сначала подключите Supabase', 'error');
                return;
            }
            migrateBtn.disabled = true;
            migrateBtn.textContent = 'Перенос...';
            LeshozDB.migrateAllFromLocalStorage().then(function(report) {
                var msg = 'Перенесено: ' + (report.migrated.length ? report.migrated.join(', ') : 'нет данных');
                if (report.errors.length) msg += '. Ошибки: ' + report.errors.length;
                if (typeof showNotification === 'function') showNotification(msg, report.errors.length ? 'warning' : 'success');
                if (statusText) statusText.textContent = msg;
                refresh();
            }).catch(function(err) {
                if (typeof showNotification === 'function') showNotification((err && err.message) || 'Ошибка переноса', 'error');
            }).finally(function() {
                migrateBtn.disabled = false;
                migrateBtn.textContent = 'Перенести данные с сайта в БД';
            });
        });
    }

    if (refreshBtn) refreshBtn.addEventListener('click', refresh);
    refresh();
}

// ===== SUPABASE =====

function mergeProfileFromDb(existing, profile) {
    existing = existing || {};
    profile = profile || {};
    var merged = Object.assign({}, existing);
    Object.keys(profile).forEach(function(key) {
        var val = profile[key];
        if (val == null) return;
        if (typeof val === 'string' && val.trim() === '') return;
        merged[key] = val;
    });
    if (existing.avatar && !profile.avatar) merged.avatar = existing.avatar;
    return merged;
}

function getStoredPasswordForEmail(email) {
    if (!email) return null;
    var key = email.trim().toLowerCase();
    try {
        var sessionPwd = sessionStorage.getItem('leshoz_auth_pwd_' + key);
        if (sessionPwd) return sessionPwd;
    } catch (e) {}
    var acc = findLocalAccount(email, null);
    return acc && acc.password ? acc.password : null;
}

function rememberAuthPassword(email, password) {
    if (!email || !password) return;
    try {
        sessionStorage.setItem('leshoz_auth_pwd_' + email.trim().toLowerCase(), password);
    } catch (e) {}
}

function validateSupabaseAuthOnLoad() {
    if (typeof window.LeshozDB === 'undefined' || !LeshozDB.isEnabled()) return;
    var path = (window.location.pathname || '').toLowerCase();
    if (path.indexOf('login.html') >= 0 || path.indexOf('register.html') >= 0) return;
    if (localStorage.getItem('isLoggedIn') !== 'true') return;

    LeshozDB.hasActiveSession().then(function(ok) {
        if (ok) {
            localStorage.setItem('supabaseSessionOk', 'true');
            return;
        }
        localStorage.removeItem('isLoggedIn');
        localStorage.removeItem('supabaseSessionOk');
        localStorage.removeItem('userData');
        var returnUrl = encodeURIComponent(window.location.href || 'index.html');
        window.location.replace('login.html?return=' + returnUrl);
    });
}

function initSupabaseSession() {
    if (typeof window.LeshozDB === 'undefined' || !LeshozDB.isEnabled()) return;
    LeshozDB.initSession().then(function(session) {
        if (!session) {
            if (localStorage.getItem('isLoggedIn') === 'true') {
                localStorage.removeItem('isLoggedIn');
                localStorage.removeItem('supabaseSessionOk');
            }
            return;
        }
        localStorage.setItem('isLoggedIn', 'true');
        localStorage.setItem('supabaseSessionOk', 'true');
        return LeshozDB.fetchProfile();
    }).then(function(profile) {
        if (!profile) return;
        var existing = {};
        try {
            existing = JSON.parse(localStorage.getItem('userData') || '{}');
        } catch (e) {}
        var userData = mergeProfileFromDb(existing, profile);
        if (userData.firstName && userData.lastName) {
            userData.fullName = userData.lastName + ' ' + userData.firstName + (userData.middleName ? ' ' + userData.middleName : '');
            userData.initials = (userData.firstName.charAt(0) + userData.lastName.charAt(0)).toUpperCase();
        }
        if (userData.department && typeof getDepartmentBadge === 'function') {
            userData.departmentBadge = userData.departmentBadge || getDepartmentBadge(userData.department);
        }
        localStorage.setItem('userData', JSON.stringify(userData));
        if (document.querySelector('.profile-main-card') && typeof fillProfileFormFields === 'function') {
            fillProfileFormFields(userData);
            updateProfileSummary(userData);
            updateProfileHeader(userData);
        }
    }).catch(function() {});
}

// ===== АВТОРИЗАЦИЯ (локальный fallback для бета-режима) =====

var LOCAL_ACCOUNTS_KEY = 'leshoz_local_accounts';

function getLocalAccountsMap() {
    try {
        var raw = localStorage.getItem(LOCAL_ACCOUNTS_KEY);
        return raw ? JSON.parse(raw) : {};
    } catch (e) { return {}; }
}

function saveLocalAccount(email, password, profile) {
    var key = (email || '').trim().toLowerCase();
    if (!key) return;
    var map = getLocalAccountsMap();
    map[key] = {
        password: password,
        firstName: profile.firstName || '',
        lastName: profile.lastName || '',
        department: profile.department || ''
    };
    try { localStorage.setItem(LOCAL_ACCOUNTS_KEY, JSON.stringify(map)); } catch (e) {}
}

function findLocalAccount(email, password) {
    var key = (email || '').trim().toLowerCase();
    if (!key) return null;
    var acc = getLocalAccountsMap()[key];
    if (!acc) return null;
    if (password && acc.password !== password) return null;
    return acc;
}

function profileFromLocalAccount(localAcc, email) {
    var deptCode = getDepartmentCode(localAcc.department);
    var base = {
        email: email,
        firstName: localAcc.firstName,
        lastName: localAcc.lastName,
        department: deptCode || localAcc.department || '',
        departmentBadge: getDepartmentBadge(deptCode) || localAcc.department || ''
    };
    if (localAcc.profileData) {
        return Object.assign({}, localAcc.profileData, base);
    }
    return base;
}

function translateAuthError(message) {
    var msg = (message || '').toLowerCase();
    if (msg.indexOf('rate limit') >= 0 || msg.indexOf('email rate') >= 0) {
        return 'Превышен лимит писем Supabase. Аккаунт будет создан локально в браузере — войдите с тем же email и паролем.';
    }
    if (msg.indexOf('already registered') >= 0 || msg.indexOf('already been registered') >= 0) {
        return 'Этот email уже зарегистрирован. Попробуйте войти или используйте другой адрес.';
    }
    if (msg.indexOf('invalid email') >= 0) {
        return 'Некорректный формат email. Пример: name@leshoz.ru';
    }
    if (msg.indexOf('password') >= 0 && msg.indexOf('least') >= 0) {
        return 'Пароль слишком короткий. Минимум 8 символов.';
    }
    if (msg.indexOf('invalid login') >= 0 || msg.indexOf('invalid credentials') >= 0) {
        return 'Неверный email или пароль.';
    }
    return message || 'Ошибка авторизации';
}

function shouldUseLocalAuthFallback(error) {
    if (!error) return true;
    var msg = (error.message || String(error)).toLowerCase();
    if (msg.indexOf('already registered') >= 0 || msg.indexOf('already been registered') >= 0) return false;
    if (msg.indexOf('invalid email') >= 0) return false;
    return true;
}

function saveRegistrationLocally(payload, password, loginUrl, options) {
    options = options || {};
    var regData = {
        email: payload.email,
        firstName: payload.regName,
        lastName: payload.regSurname,
        department: payload.regDepartment
    };
    try {
        localStorage.setItem('registrationData', JSON.stringify(regData));
        saveLocalAccount(payload.email, password, regData);
    } catch (e) {}
    function redirect() {
        setTimeout(function() { window.location.href = loginUrl; }, options.delay || 1500);
    }
    function afterSave() {
        var text = options.message || 'Регистрация успешна! Войдите с указанным email и паролем.';
        if (typeof showNotification === 'function') showNotification(text, options.type || 'success');
        else alert(text);
        redirect();
    }
    if (typeof submitFormToAPI === 'function') {
        submitFormToAPI(payload, 'user').then(function(r) {
            if (r.ok || !r.data || !r.data.message) afterSave();
            else afterSave();
        }).catch(afterSave);
    } else {
        afterSave();
    }
}

function applyUserDataAfterLogin(email, password, regData) {
    if (typeof window.LeshozDB === 'undefined' || !LeshozDB.isEnabled()) {
        showNotification('Supabase не настроен. Вход невозможен.', 'error');
        return;
    }
    if (!password) {
        showNotification('Введите пароль', 'error');
        return;
    }

    rememberAuthPassword(email, password);

    LeshozDB.signIn(email, password).then(function(result) {
        if (result.error) throw result.error;
        if (!result.data || !result.data.session) {
            throw new Error('Подтвердите email в письме от Supabase или отключите подтверждение email в настройках Supabase.');
        }
        return LeshozDB.fetchProfile().catch(function() { return null; });
    }).then(function(profile) {
        var userData = Object.assign({}, profile || {});
        userData.email = email;
        if (regData) {
            userData.firstName = userData.firstName || regData.firstName || '';
            userData.lastName = userData.lastName || regData.lastName || '';
            if (regData.department) {
                userData.department = getDepartmentCode(regData.department) || regData.department;
                userData.departmentBadge = getDepartmentBadge(userData.department) || regData.department;
            }
            localStorage.removeItem('registrationData');
        }
        if (userData.firstName && userData.lastName) {
            userData.fullName = userData.lastName + ' ' + userData.firstName + (userData.middleName ? ' ' + userData.middleName : '');
            userData.initials = (userData.firstName.charAt(0) + userData.lastName.charAt(0)).toUpperCase();
        }
        saveLocalAccount(email, password, userData);
        localStorage.setItem('userData', JSON.stringify(userData));
        localStorage.setItem('isLoggedIn', 'true');
        localStorage.setItem('supabaseSessionOk', 'true');
        showNotification('Вход выполнен успешно', 'success');
        var returnUrl = 'index.html';
        try {
            var params = new URLSearchParams(window.location.search);
            var returnParam = params.get('return');
            if (returnParam) {
                var decoded = decodeURIComponent(returnParam);
                if (decoded && decoded.indexOf('login.html') < 0 && decoded.indexOf('register.html') < 0) {
                    returnUrl = decoded;
                }
            }
        } catch (err) {}
        setTimeout(function() { window.location.href = returnUrl; }, 800);
    }).catch(function(err) {
        localStorage.removeItem('isLoggedIn');
        localStorage.removeItem('supabaseSessionOk');
        var msg = translateAuthError(err && err.message);
        showNotification(msg, 'error');
    });
}

// ===== АВТОРИЗАЦИЯ =====

function initLogin() {
    const loginForm = document.getElementById('loginForm');
    
    if (loginForm) {
        loginForm.addEventListener('submit', function(e) {
            e.preventDefault();
            
            const email = document.getElementById('email').value.trim();
            const password = document.getElementById('password').value;
            
            if (!email) {
                if (typeof showNotification === 'function') showNotification('Введите email', 'error');
                return;
            }

            rememberAuthPassword(email, password);
            
            // Здесь должна быть логика авторизации
            // ВАЖНО: В продакшене не логируем пароли!
            if (typeof DEBUG !== 'undefined' && DEBUG) {
                console.log('Авторизация:', { email });
            }
            
            var regDataStr = localStorage.getItem('registrationData');
            var regData = null;
            if (regDataStr) {
                try {
                    regData = JSON.parse(regDataStr);
                    if (regData && regData.email && regData.email.toLowerCase() !== email.toLowerCase()) regData = null;
                } catch (e) { regData = null; }
            }
            applyUserDataAfterLogin(email, password, regData);
        });
    }
    
    // Параллакс эффект для фона при движении мыши (с debounce для производительности)
    const handleLoginMouseMove = debounce(function(e) {
        const treeShadows = document.querySelector('.tree-shadows');
        if (treeShadows) {
            const x = (e.clientX / window.innerWidth - 0.5) * 20;
            const y = (e.clientY / window.innerHeight - 0.5) * 20;
            treeShadows.style.transform = `translate(${x}px, ${y}px)`;
        }
    }, 16); // ~60 FPS
    
    document.addEventListener('mousemove', handleLoginMouseMove, { passive: true });
}

function initRegister() {
    var formEl = document.getElementById('registerForm');
    if (!formEl || formEl.dataset.bound === '1') return;
    formEl.dataset.bound = '1';

    var returnParam = '';
    try {
        var p = new URLSearchParams(window.location.search);
        if (p.get('return')) returnParam = '?return=' + encodeURIComponent(p.get('return'));
    } catch (e) {}
    var loginUrl = 'login.html' + returnParam;
    var linkEl = document.getElementById('registerToLoginLink');
    if (linkEl) linkEl.href = loginUrl;

    formEl.addEventListener('submit', function(e) {
        e.preventDefault();
        var emailEl = document.getElementById('reg-email');
        var password = document.getElementById('reg-password').value;
        var passwordConfirm = document.getElementById('reg-password-confirm').value;
        var email = emailEl ? emailEl.value.trim() : '';

        if (!email) {
            if (typeof showNotification === 'function') showNotification('Введите email', 'error');
            else alert('Введите email');
            if (emailEl) emailEl.focus();
            return;
        }
        if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
            if (typeof showNotification === 'function') showNotification('Некорректный формат email', 'error');
            else alert('Некорректный формат email');
            if (emailEl) emailEl.focus();
            return;
        }
        if (password !== passwordConfirm) {
            if (typeof showNotification === 'function') showNotification('Пароли не совпадают', 'error');
            else alert('Пароли не совпадают');
            return;
        }
        if (password.length < 8) {
            if (typeof showNotification === 'function') showNotification('Пароль должен быть не короче 8 символов', 'error');
            else alert('Пароль должен быть не короче 8 символов');
            return;
        }

        var payload = {
            formType: 'user',
            email: email,
            regName: document.getElementById('reg-name').value.trim(),
            regSurname: document.getElementById('reg-surname').value.trim(),
            regDepartment: document.getElementById('reg-department').value || ''
        };

        var submitBtn = formEl.querySelector('button[type="submit"]');
        if (submitBtn) submitBtn.disabled = true;

        function showRegisterError(err) {
            var errText = translateAuthError(err && err.message);
            if (typeof showNotification === 'function') showNotification(errText, 'error');
            else alert(errText);
            if (submitBtn) submitBtn.disabled = false;
        }

        if (typeof window.LeshozDB !== 'undefined' && LeshozDB.isEnabled()) {
            LeshozDB.signUp(payload.email, password, {
                firstName: payload.regName,
                lastName: payload.regSurname,
                department: payload.regDepartment
            }).then(function(result) {
                if (result.error) {
                    showRegisterError(result.error);
                    return;
                }
                saveLocalAccount(payload.email, password, {
                    firstName: payload.regName,
                    lastName: payload.regSurname,
                    department: payload.regDepartment
                });
                var signupMsg = result.data && result.data.session
                    ? 'Регистрация успешна! Сейчас выполняется вход…'
                    : 'Аккаунт создан. Подтвердите email (письмо от Supabase), затем войдите.';
                if (typeof showNotification === 'function') showNotification(signupMsg, 'success');
                if (result.data && result.data.session) {
                    setTimeout(function() { window.location.href = loginUrl; }, 1200);
                } else {
                    setTimeout(function() { window.location.href = loginUrl; }, 2000);
                }
            }).catch(showRegisterError);
        } else {
            showRegisterError(new Error('Supabase не настроен. Регистрация недоступна.'));
        }
    });
}

// Инициализация при загрузке страницы авторизации
if (document.querySelector('.login-page')) {
    document.addEventListener('DOMContentLoaded', function() {
        initLogin();
        initRegister();
    });
}

// ===== ПРОФИЛЬ ПОЛЬЗОВАТЕЛЯ =====

var PROFILE_EDITABLE_FIELDS = [
    'profileFirstName', 'profileLastName', 'profileMiddleName', 'profileBirthDate', 'profileSnils',
    'profileEmail', 'profileMessenger', 'profilePhone', 'profileWorkPhone', 'profileEmergencyContact', 'profileAddress',
    'profileWorkPosition', 'profileWorkDepartment', 'profileSite', 'profileHireDate', 'profileEmployeeNumber'
];

function formatProfileDisplayDate(value) {
    if (!value) return '';
    var parts = String(value).split('-');
    if (parts.length === 3) return parts[2] + '.' + parts[1] + '.' + parts[0];
    return value;
}

function computeExperienceFromHireDate(hireDate) {
    if (!hireDate) return '';
    var d = new Date(hireDate);
    if (isNaN(d.getTime())) return '';
    var years = Math.floor((Date.now() - d.getTime()) / (365.25 * 24 * 3600 * 1000));
    if (years < 1) return 'менее года';
    var mod10 = years % 10;
    var mod100 = years % 100;
    var word = 'лет';
    if (mod10 === 1 && mod100 !== 11) word = 'год';
    else if (mod10 >= 2 && mod10 <= 4 && (mod100 < 10 || mod100 >= 20)) word = 'года';
    return years + ' ' + word;
}

function profileDisplayValue(value, emptyLabel) {
    emptyLabel = emptyLabel || 'Не указано';
    if (value == null || String(value).trim() === '') return emptyLabel;
    return String(value).trim();
}

function setProfileSummaryField(id, value, emptyLabel) {
    var el = document.getElementById(id);
    if (!el) return;
    var text = profileDisplayValue(value, emptyLabel);
    el.textContent = text;
    el.classList.toggle('is-empty', text === (emptyLabel || 'Не указано'));
}

function updateProfileSummary(userData) {
    userData = userData || {};
    setProfileSummaryField('profileSummaryEmail', userData.email);
    setProfileSummaryField('profileSummaryPhone', userData.phone);
    setProfileSummaryField('profileSummaryWorkPhone', userData.workPhone);
    setProfileSummaryField('profileSummaryBirthDate', formatProfileDisplayDate(userData.birthDate));
    setProfileSummaryField('profileSummaryEmployeeNumber', userData.employeeNumber);
    setProfileSummaryField('profileSummaryHireDate', formatProfileDisplayDate(userData.hireDate));
    setProfileSummaryField('profileSummarySite', userData.site);
    setProfileSummaryField('profileSummaryMessenger', userData.messenger);
    setProfileSummaryField('profileSummaryAddress', userData.address);
    setProfileSummaryField('profileSummaryEmergency', userData.emergencyContact);
}

function fillProfileFormFields(userData) {
    userData = userData || {};
    var map = {
        profileFirstName: userData.firstName,
        profileLastName: userData.lastName,
        profileMiddleName: userData.middleName,
        profileBirthDate: userData.birthDate,
        profileSnils: userData.snils,
        profileEmail: userData.email,
        profileMessenger: userData.messenger,
        profilePhone: userData.phone,
        profileWorkPhone: userData.workPhone,
        profileEmergencyContact: userData.emergencyContact,
        profileAddress: userData.address,
        profileWorkPosition: userData.position,
        profileWorkDepartment: userData.departmentBadge || userData.department,
        profileSite: userData.site,
        profileHireDate: userData.hireDate,
        profileEmployeeNumber: userData.employeeNumber
    };
    Object.keys(map).forEach(function(id) {
        var el = document.getElementById(id);
        if (el) el.value = map[id] || '';
    });
}

function updateProfileHeader(userData) {
    userData = userData || {};
    var nameElement = document.getElementById('profileFullName');
    if (nameElement) {
        if (userData.fullName) {
            nameElement.textContent = userData.fullName;
        } else if (userData.lastName && userData.firstName && userData.middleName) {
            nameElement.textContent = userData.lastName + ' ' + userData.firstName + ' ' + userData.middleName;
        } else if (userData.lastName && userData.firstName) {
            nameElement.textContent = userData.lastName + ' ' + userData.firstName;
        }
    }
    var positionElement = document.getElementById('profilePosition');
    if (positionElement) positionElement.textContent = userData.position || 'Сотрудник';
    var departmentElement = document.getElementById('profileDepartment');
    if (departmentElement) {
        departmentElement.textContent = userData.departmentBadge || getDepartmentBadge(userData.department) || userData.department || '';
    }
    var departmentBadge = document.getElementById('profileDepartmentBadge');
    if (departmentBadge) {
        departmentBadge.textContent = userData.departmentBadge || getDepartmentBadge(userData.department) || '—';
    }
    var experienceBadge = document.getElementById('profileExperience');
    if (experienceBadge) {
        var exp = userData.experience || computeExperienceFromHireDate(userData.hireDate);
        experienceBadge.textContent = exp ? ('Стаж: ' + exp) : 'Стаж: не указан';
    }
}

function initProfile() {
    // Загружаем данные профиля только на странице профиля
    if (!document.querySelector('.profile-main-card')) {
        return;
    }
    
    // Получаем данные пользователя из localStorage
    const userDataStr = localStorage.getItem('userData');
    var userData = {};
    if (userDataStr) {
        try {
            userData = JSON.parse(userDataStr);
        } catch (e) {
            if (typeof DEBUG !== 'undefined' && DEBUG) {
                console.error('Ошибка парсинга userData:', e);
            }
        }
    }
    
    // Обновляем аватар
    const avatarElement = document.getElementById('avatarInitials');
    const avatarContainer = document.getElementById('profileAvatar');
    if (avatarContainer) {
        if (userData.avatar) {
            applyAvatarToUi(userData.avatar, avatarContainer);
        } else if (avatarElement) {
            // Показываем инициалы (формируем из данных пользователя)
            let initials = userData.initials;
            if (!initials) {
                if (userData.firstName && userData.lastName) {
                    initials = (userData.firstName.charAt(0) + userData.lastName.charAt(0)).toUpperCase();
                } else if (userData.fullName) {
                    initials = getInitials(userData.fullName);
                } else {
                    initials = '??';
                }
            }
            avatarElement.textContent = initials;
            avatarElement.style.display = 'flex';
        }
    }
    
    updateProfileHeader(userData);
    fillProfileFormFields(userData);
    updateProfileSummary(userData);
    initAvatarUpload();
    if (document.querySelector('.bubble-charts')) initBubbleStats();
    if (typeof syncProfileData === 'function') syncProfileData();
    initProfileSyncStatus();
}

function renderProfileSyncStatus(status) {
    var box = document.getElementById('profileSyncStatus');
    var textEl = document.getElementById('profileSyncStatusText');
    if (!box || !textEl || !status) return;
    box.classList.remove('profile-sync-status--ok', 'profile-sync-status--warn', 'profile-sync-status--error');
    if (status.ok) {
        box.classList.add('profile-sync-status--ok');
    } else if (status.protocol === 'file:') {
        box.classList.add('profile-sync-status--error');
    } else {
        box.classList.add('profile-sync-status--warn');
    }
    textEl.textContent = status.message || 'Не удалось проверить подключение';
}

function initProfileSyncStatus() {
    var box = document.getElementById('profileSyncStatus');
    var textEl = document.getElementById('profileSyncStatusText');
    if (!box || !textEl) return;

    var userData = {};
    try {
        userData = JSON.parse(localStorage.getItem('userData') || '{}');
    } catch (e) {}

    if (window.location.protocol === 'file:') {
        renderProfileSyncStatus({
            ok: false,
            protocol: 'file:',
            message: 'Сайт открыт неправильно. Запустите файл ЗАПУСК.bat и откройте http://localhost:3000/profile.html'
        });
        return;
    }

    if (typeof window.LeshozDB === 'undefined' || !LeshozDB.isEnabled()) {
        renderProfileSyncStatus({
            ok: false,
            message: 'Supabase не настроен — сохранение в базу недоступно.'
        });
        return;
    }

    textEl.textContent = 'Проверка подключения…';

    LeshozDB.hasActiveSession().then(function(hasSession) {
        if (hasSession) {
            return LeshozDB.checkProfileSyncStatus(userData.email, getStoredPasswordForEmail(userData.email));
        }
        var pwd = getStoredPasswordForEmail(userData.email);
        if (!pwd) {
            renderProfileSyncStatus({
                ok: false,
                message: 'Нет сессии Supabase. Выйдите и войдите на login.html с email и паролем из регистрации.'
            });
            return null;
        }
        return LeshozDB.checkProfileSyncStatus(userData.email, pwd);
    }).then(function(status) {
        if (status) renderProfileSyncStatus(status);
    }).catch(function(err) {
        renderProfileSyncStatus({
            ok: false,
            message: (err && err.message) || 'Ошибка проверки Supabase'
        });
    });
}

// Маппинг кода отдела на отображаемое название (из формы регистрации)
function getDepartmentBadge(code) {
    var map = {
        forestry: 'Лесное хозяйство',
        ecology: 'Экология',
        reforestation: 'Лесовосстановление',
        safety: 'Техника безопасности',
        administration: 'Администрация'
    };
    return (code && map[code]) ? map[code] : (code || '');
}

function getDepartmentCode(displayOrCode) {
    if (!displayOrCode) return '';
    var map = {
        forestry: 'forestry',
        ecology: 'ecology',
        reforestation: 'reforestation',
        safety: 'safety',
        administration: 'administration',
        'лесное хозяйство': 'forestry',
        'экология': 'ecology',
        'лесовосстановление': 'reforestation',
        'техника безопасности': 'safety',
        'администрация': 'administration'
    };
    var key = String(displayOrCode).trim().toLowerCase();
    return map[key] || '';
}

// Функция для получения инициалов из имени
function getInitials(name) {
    if (!name) return '??';
    const parts = name.trim().split(' ');
    if (parts.length >= 2) {
        return (parts[0][0] + parts[1][0]).toUpperCase();
    }
    return name.substring(0, 2).toUpperCase();
}

// Инициализация загрузки аватарки
function resizeAvatarImage(file, maxSize) {
    maxSize = maxSize || 512;
    return new Promise(function(resolve, reject) {
        var objectUrl = URL.createObjectURL(file);
        var img = new Image();
        img.onload = function() {
            URL.revokeObjectURL(objectUrl);
            var w = img.width;
            var h = img.height;
            if (w > maxSize || h > maxSize) {
                if (w >= h) {
                    h = Math.round(h * maxSize / w);
                    w = maxSize;
                } else {
                    w = Math.round(w * maxSize / h);
                    h = maxSize;
                }
            }
            var canvas = document.createElement('canvas');
            canvas.width = w;
            canvas.height = h;
            var ctx = canvas.getContext('2d');
            ctx.drawImage(img, 0, 0, w, h);
            canvas.toBlob(function(blob) {
                if (!blob) {
                    reject(new Error('Не удалось обработать изображение'));
                    return;
                }
                resolve(new File([blob], 'avatar.jpg', { type: 'image/jpeg' }));
            }, 'image/jpeg', 0.88);
        };
        img.onerror = function() {
            URL.revokeObjectURL(objectUrl);
            reject(new Error('Не удалось прочитать изображение'));
        };
        img.src = objectUrl;
    });
}

function applyAvatarToUi(avatarUrl, avatarContainer) {
    if (!avatarContainer || !avatarUrl) return;
    var avatarInner = avatarContainer.querySelector('.avatar-inner');
    var avatarInitials = avatarContainer.querySelector('.avatar-initials');
    if (avatarInitials) avatarInitials.style.display = 'none';
    if (!avatarInner) return;
    var avatarImg = avatarInner.querySelector('img');
    if (!avatarImg) {
        avatarImg = document.createElement('img');
        avatarImg.style.width = '100%';
        avatarImg.style.height = '100%';
        avatarImg.style.borderRadius = '50%';
        avatarImg.style.objectFit = 'cover';
        avatarInner.appendChild(avatarImg);
    }
    avatarImg.src = avatarUrl;
    avatarImg.alt = 'Аватар';

    var userAvatarSmall = document.getElementById('userAvatarSmall');
    if (userAvatarSmall) {
        var navInitials = userAvatarSmall.querySelector('.user-avatar-initials');
        if (navInitials) navInitials.style.display = 'none';
        var navImg = userAvatarSmall.querySelector('img');
        if (!navImg) {
            navImg = document.createElement('img');
            navImg.style.width = '100%';
            navImg.style.height = '100%';
            navImg.style.borderRadius = '50%';
            navImg.style.objectFit = 'cover';
            userAvatarSmall.appendChild(navImg);
        }
        navImg.src = avatarUrl;
    }
}

function setAvatarUploading(avatarContainer, uploading) {
    if (!avatarContainer) return;
    avatarContainer.dataset.uploading = uploading ? '1' : '0';
    avatarContainer.classList.toggle('is-uploading', !!uploading);
}

function saveAvatarUrlToProfile(avatarUrl) {
    var userDataStr = localStorage.getItem('userData');
    if (!userDataStr) return Promise.reject(new Error('Данные профиля не найдены'));
    var userData;
    try {
        userData = JSON.parse(userDataStr);
    } catch (e) {
        return Promise.reject(new Error('Ошибка данных профиля'));
    }
    userData.avatar = avatarUrl;
    localStorage.setItem('userData', JSON.stringify(userData));
    localStorage.setItem('userAvatar', avatarUrl);

    if (typeof window.LeshozDB === 'undefined' || !LeshozDB.isEnabled()) {
        return Promise.resolve(avatarUrl);
    }
    var authPassword = getStoredPasswordForEmail(userData.email);
    return LeshozDB.updateProfile(userData, {
        email: userData.email,
        password: authPassword
    }).then(function() {
        return avatarUrl;
    });
}

function handleAvatarFileSelected(file, avatarContainer) {
    if (!file.type || file.type.indexOf('image/') !== 0) {
        showNotification('Выберите файл изображения (JPG, PNG, WebP)', 'error');
        return;
    }
    if (file.size > 5 * 1024 * 1024) {
        showNotification('Размер файла не должен превышать 5 MB', 'error');
        return;
    }
    if (typeof window.LeshozDB === 'undefined' || !LeshozDB.isEnabled()) {
        showNotification('Supabase не настроен — загрузка фото недоступна', 'error');
        return;
    }

    setAvatarUploading(avatarContainer, true);
    showNotification('Загрузка фото…', 'info');

    resizeAvatarImage(file).then(function(resizedFile) {
        return LeshozDB.uploadAvatar(resizedFile);
    }).then(function(publicUrl) {
        applyAvatarToUi(publicUrl, avatarContainer);
        return saveAvatarUrlToProfile(publicUrl);
    }).then(function() {
        syncProfileData();
        showNotification('Фото сохранено в базе данных', 'success');
    }).catch(function(err) {
        console.error('Ошибка загрузки аватара:', err);
        showNotification((err && err.message) || 'Не удалось загрузить фото', 'error');
    }).finally(function() {
        setAvatarUploading(avatarContainer, false);
    });
}

function initAvatarUpload() {
    var avatarContainer = document.getElementById('profileAvatar') || document.querySelector('.profile-avatar-glass');
    if (!avatarContainer || avatarContainer.dataset.avatarBound === '1') return;
    avatarContainer.dataset.avatarBound = '1';

    var fileInput = document.getElementById('avatarUpload');
    if (!fileInput) {
        fileInput = document.createElement('input');
        fileInput.type = 'file';
        fileInput.accept = 'image/jpeg,image/png,image/webp,image/gif';
        fileInput.style.display = 'none';
        fileInput.id = 'avatarUpload';
        document.body.appendChild(fileInput);
    }

    avatarContainer.style.cursor = 'pointer';
    avatarContainer.title = 'Нажмите, чтобы загрузить фото';

    avatarContainer.addEventListener('click', function() {
        if (avatarContainer.dataset.uploading === '1') return;
        fileInput.click();
    });

    fileInput.addEventListener('change', function(e) {
        var file = e.target.files && e.target.files[0];
        fileInput.value = '';
        if (!file) return;
        handleAvatarFileSelected(file, avatarContainer);
    });
}

// ===== ОТОБРАЖЕНИЕ АККАУНТА В НАВИГАЦИИ =====
function initUserAccount() {
    const userAccount = document.getElementById('userAccount');
    const authButtons = document.getElementById('authButtons');
    
    if (!userAccount || !authButtons) {
        return;
    }
    
    // Проверяем, авторизован ли пользователь
    const isLoggedIn = localStorage.getItem('isLoggedIn') === 'true';
    const userDataStr = localStorage.getItem('userData');
    
    if (isLoggedIn && userDataStr) {
        let userData;
        try {
            userData = JSON.parse(userDataStr);
        } catch (e) {
            if (typeof DEBUG !== 'undefined' && DEBUG) {
                console.error('Ошибка парсинга userData:', e);
            }
            return;
        }
        
        // Показываем информацию об аккаунте
        userAccount.style.display = 'flex';
        authButtons.style.display = 'none';
        
        // Обновляем имя
        const userName = document.getElementById('userName');
        if (userName) {
            // Форматируем имя: Иванов П.С.
            const firstName = userData.firstName || '';
            const lastName = userData.lastName || '';
            const middleName = userData.middleName || '';
            
            let shortName = '';
            if (lastName) {
                shortName = lastName;
                if (firstName) {
                    shortName += ' ' + firstName.charAt(0).toUpperCase() + '.';
                }
                if (middleName) {
                    shortName += middleName.charAt(0).toUpperCase() + '.';
                }
            } else if (userData.fullName) {
                // Если нет отдельных полей, но есть fullName, парсим его
                const nameParts = userData.fullName.trim().split(' ');
                if (nameParts.length >= 2) {
                    shortName = nameParts[0]; // Фамилия
                    if (nameParts[1]) {
                        shortName += ' ' + nameParts[1].charAt(0).toUpperCase() + '.';
                    }
                    if (nameParts[2]) {
                        shortName += nameParts[2].charAt(0).toUpperCase() + '.';
                    }
                } else {
                    shortName = userData.fullName;
                }
            }
            
            userName.textContent = shortName || 'Пользователь';
        }
        
        // Обновляем аватар
        const userAvatarSmall = document.getElementById('userAvatarSmall');
        const userAvatarInitials = document.getElementById('userAvatarInitials');
        
        if (userAvatarSmall) {
            if (userData.avatar) {
                // Показываем загруженную аватарку
                if (userAvatarInitials) {
                    userAvatarInitials.style.display = 'none';
                }
                let avatarImg = userAvatarSmall.querySelector('img');
                if (!avatarImg) {
                    avatarImg = document.createElement('img');
                    avatarImg.style.width = '100%';
                    avatarImg.style.height = '100%';
                    avatarImg.style.borderRadius = '50%';
                    avatarImg.style.objectFit = 'cover';
                    userAvatarSmall.appendChild(avatarImg);
                }
                avatarImg.src = userData.avatar;
            } else if (userAvatarInitials) {
                // Показываем инициалы (формируем из данных пользователя)
                let initials = userData.initials;
                if (!initials) {
                    if (userData.firstName && userData.lastName) {
                        initials = (userData.firstName.charAt(0) + userData.lastName.charAt(0)).toUpperCase();
                    } else if (userData.fullName) {
                        initials = getInitials(userData.fullName);
                    } else {
                        initials = '??';
                    }
                }
                userAvatarInitials.textContent = initials;
                userAvatarInitials.style.display = 'flex';
            }
        }
    } else {
        // Показываем кнопки входа
            userAccount.style.display = 'none';
            authButtons.style.display = 'flex';
    }
}

// Переключение меню пользователя
function toggleUserMenu() {
    const dropdownMenu = document.getElementById('userDropdownMenu');
    if (dropdownMenu) {
        const isVisible = dropdownMenu.style.display !== 'none';
        dropdownMenu.style.display = isVisible ? 'none' : 'block';
    }
}

// Закрытие меню при клике вне его
document.addEventListener('click', function(e) {
    const userAccount = document.getElementById('userAccount');
    const dropdownMenu = document.getElementById('userDropdownMenu');
    const toggleButton = document.getElementById('userAccountToggle');
    
    if (userAccount && dropdownMenu && toggleButton) {
        if (!userAccount.contains(e.target) && dropdownMenu.style.display !== 'none') {
            dropdownMenu.style.display = 'none';
        }
    }
});

// Выход из аккаунта
function logout() {
    var redirect = function() {
        localStorage.removeItem('userData');
        localStorage.removeItem('isLoggedIn');
        localStorage.removeItem('supabaseSessionOk');
        localStorage.removeItem('userAvatar');
        if (typeof showNotification === 'function') {
            showNotification('Вы вышли из аккаунта', 'success');
        }
        setTimeout(function() {
            window.location.href = 'login.html';
        }, 500);
    };
    if (typeof window.LeshozDB !== 'undefined' && LeshozDB.isEnabled()) {
        LeshozDB.signOut().finally(redirect);
    } else {
        redirect();
    }
}

// ===== РЕДАКТИРОВАНИЕ ПРОФИЛЯ =====
let isEditMode = false;
let originalUserData = null;

function applyProfileEditModeState() {
    const editBtn = document.getElementById('editProfileBtn');
    const saveBtn = document.getElementById('saveProfileBtn');
    const cancelBtn = document.getElementById('cancelEditBtn');
    const editableFields = PROFILE_EDITABLE_FIELDS;

    if (isEditMode) {
        // Сохраняем оригинальные данные
        const userDataStr = localStorage.getItem('userData');
        if (userDataStr) {
            try {
                originalUserData = JSON.parse(userDataStr);
            } catch (e) {
                if (typeof DEBUG !== 'undefined' && DEBUG) {
                    console.error('Ошибка парсинга userData:', e);
                }
                originalUserData = null;
            }
        }
        
        // Делаем поля редактируемыми
        editableFields.forEach(fieldId => {
            const field = document.getElementById(fieldId);
            if (field) {
                field.removeAttribute('readonly');
                field.classList.add('editing');
            }
        });
        
        // Показываем кнопки сохранения и отмены
        if (editBtn) editBtn.style.display = 'none';
        if (saveBtn) saveBtn.style.display = 'inline-flex';
        if (cancelBtn) cancelBtn.style.display = 'inline-flex';
        if (saveBtn) {
            saveBtn.dataset.saving = '0';
            saveBtn.disabled = false;
            saveBtn.textContent = 'Сохранить изменения';
        }
    } else {
        // Возвращаем поля в режим только для чтения
        editableFields.forEach(fieldId => {
            const field = document.getElementById(fieldId);
            if (field) {
                field.setAttribute('readonly', 'readonly');
                field.classList.remove('editing');
            }
        });
        
        // Показываем кнопку редактирования
        if (editBtn) editBtn.style.display = 'inline-flex';
        if (saveBtn) saveBtn.style.display = 'none';
        if (cancelBtn) cancelBtn.style.display = 'none';
    }
}

// Переключение режима редактирования
function toggleEditMode() {
    isEditMode = !isEditMode;
    if (isEditMode) {
        const userDataStr = localStorage.getItem('userData');
        if (userDataStr) {
            try {
                originalUserData = JSON.parse(userDataStr);
            } catch (e) {
                originalUserData = null;
            }
        }
    }
    applyProfileEditModeState();
}

function exitEditMode() {
    if (!isEditMode) return;
    isEditMode = false;
    applyProfileEditModeState();
    resetSaveProfileButton();
}

// Сохранение изменений профиля
function resetSaveProfileButton() {
    var saveBtn = document.getElementById('saveProfileBtn');
    if (!saveBtn) return;
    saveBtn.dataset.saving = '0';
    saveBtn.disabled = false;
    saveBtn.textContent = 'Сохранить изменения';
}

function saveProfile() {
    const saveBtn = document.getElementById('saveProfileBtn');
    if (saveBtn && saveBtn.dataset.saving === '1') return;
    const userDataStr = localStorage.getItem('userData');
    if (!userDataStr) {
        showNotification('Ошибка: данные пользователя не найдены', 'error');
        return;
    }
    
    let userData;
    try {
        userData = JSON.parse(userDataStr);
    } catch (e) {
        showNotification('Ошибка: неверный формат данных пользователя', 'error');
        if (typeof DEBUG !== 'undefined' && DEBUG) {
            console.error('Ошибка парсинга userData:', e);
        }
        return;
    }
    
    // Собираем данные из полей формы
    const firstName = document.getElementById('profileFirstName')?.value || '';
    const lastName = document.getElementById('profileLastName')?.value || '';
    const middleName = document.getElementById('profileMiddleName')?.value || '';
    const birthDate = document.getElementById('profileBirthDate')?.value || '';
    const email = document.getElementById('profileEmail')?.value || '';
    const messenger = document.getElementById('profileMessenger')?.value || '';
    const phone = document.getElementById('profilePhone')?.value || '';
    const workPhone = document.getElementById('profileWorkPhone')?.value || '';
    const emergencyContact = document.getElementById('profileEmergencyContact')?.value || '';
    const address = document.getElementById('profileAddress')?.value || '';
    const snils = document.getElementById('profileSnils')?.value || '';
    const position = document.getElementById('profileWorkPosition')?.value || '';
    const department = document.getElementById('profileWorkDepartment')?.value || '';
    const site = document.getElementById('profileSite')?.value || '';
    const hireDate = document.getElementById('profileHireDate')?.value || '';
    const employeeNumber = document.getElementById('profileEmployeeNumber')?.value || '';
    
    // Обновляем данные пользователя
    userData.firstName = firstName;
    userData.lastName = lastName;
    userData.middleName = middleName;
    userData.birthDate = birthDate;
    userData.snils = snils;
    userData.email = email;
    userData.messenger = messenger;
    userData.phone = phone;
    userData.workPhone = workPhone;
    userData.emergencyContact = emergencyContact;
    userData.address = address;
    userData.position = position;
    userData.departmentBadge = department;
    userData.site = site;
    userData.hireDate = hireDate;
    userData.employeeNumber = employeeNumber;
    userData.experience = computeExperienceFromHireDate(hireDate) || userData.experience || '';
    
    // Формируем полное имя
    if (lastName && firstName && middleName) {
        userData.fullName = `${lastName} ${firstName} ${middleName}`;
    } else if (lastName && firstName) {
        userData.fullName = `${lastName} ${firstName}`;
    }
    
    // Вычисляем инициалы
    if (firstName && lastName) {
        userData.initials = (firstName.charAt(0) + lastName.charAt(0)).toUpperCase();
    } else if (userData.fullName) {
        userData.initials = getInitials(userData.fullName);
    }
    
    // Обновляем отдел (код для БД + подпись для отображения)
    var deptCode = getDepartmentCode(department);
    if (deptCode) {
        userData.department = deptCode;
        userData.departmentBadge = getDepartmentBadge(deptCode);
    } else if (department) {
        userData.departmentBadge = department;
    }
    
    localStorage.setItem('userData', JSON.stringify(userData));

    function persistLocalAccountProfile() {
        if (!userData.email) return;
        var map = getLocalAccountsMap();
        var key = userData.email.trim().toLowerCase();
        if (!map[key]) return;
        map[key].profileData = Object.assign({}, userData);
        delete map[key].profileData.password;
        try { localStorage.setItem(LOCAL_ACCOUNTS_KEY, JSON.stringify(map)); } catch (e) {}
    }

    function finishProfileSave() {
        exitEditMode();
        updateProfileHeader(userData);
        updateProfileSummary(userData);
        fillProfileFormFields(userData);

        const avatarInitials = document.getElementById('avatarInitials');
        if (avatarInitials && userData.initials) {
            avatarInitials.textContent = userData.initials;
        }

        syncProfileData();
        resetSaveProfileButton();
    }

    if (saveBtn) {
        saveBtn.dataset.saving = '1';
        saveBtn.disabled = true;
        saveBtn.textContent = 'Сохранение…';
    }

    function afterProfileSaveDone(err, result) {
        finishProfileSave();
        persistLocalAccountProfile();
        if (typeof initProfileSyncStatus === 'function') {
            setTimeout(initProfileSyncStatus, 300);
        }
        if (err) {
            var msg = (err && err.message) ? err.message : 'ошибка синхронизации с БД';
            console.error('Ошибка сохранения профиля в Supabase:', err);
            if (msg.indexOf('Подтвердите email') >= 0) {
                showNotification(msg, 'warning');
            } else if (msg.indexOf('Таймаут') >= 0) {
                showNotification('Сохранение заняло слишком много времени. Данные в браузере обновлены — попробуйте ещё раз.', 'warning');
            } else if (msg.indexOf('Не авторизован') >= 0 || msg.indexOf('войдите') >= 0 || msg.indexOf('Invalid login') >= 0) {
                showNotification('Не удалось войти в Supabase. Выйдите, войдите с email и паролем на login.html, затем сохраните снова.', 'warning');
            } else if (msg.indexOf('profiles') >= 0 || msg.indexOf('relation') >= 0 || msg.indexOf('schema cache') >= 0 || msg.indexOf('permission') >= 0 || msg.indexOf('42501') >= 0) {
                showNotification('Ошибка таблицы profiles. Выполните 009 и 010 SQL-миграции в Supabase.', 'warning');
            } else {
                showNotification('Не сохранено в базу: ' + msg, 'error');
            }
            return;
        }
        var where = (result && result.savedTo === 'auth') ? ' (резерв: Auth metadata)' : '';
        showNotification('Профиль сохранён в базе данных' + where, 'success');
    }

    if (typeof window.LeshozDB !== 'undefined' && LeshozDB.isEnabled()) {
        var authPassword = getStoredPasswordForEmail(userData.email);
        LeshozDB.updateProfile(userData, {
            email: userData.email,
            password: authPassword
        }).then(function(result) {
            afterProfileSaveDone(null, result);
        }).catch(function(err) {
            afterProfileSaveDone(err, null);
        }).finally(function() {
            resetSaveProfileButton();
        });
    } else {
        finishProfileSave();
        persistLocalAccountProfile();
        showNotification('Профиль успешно обновлен (только в браузере)', 'success');
    }
}

// Отмена редактирования
function cancelEdit() {
    if (!originalUserData) {
        toggleEditMode();
        return;
    }
    
    // Восстанавливаем оригинальные данные
    const userDataStr = localStorage.getItem('userData');
    if (userDataStr) {
        let userData;
        try {
            userData = JSON.parse(userDataStr);
        } catch (e) {
            if (typeof DEBUG !== 'undefined' && DEBUG) {
                console.error('Ошибка парсинга userData:', e);
            }
            return;
        }
        
        // Восстанавливаем значения полей
        const firstNameInput = document.getElementById('profileFirstName');
        if (firstNameInput) firstNameInput.value = originalUserData.firstName || userData.firstName || '';
        
        const lastNameInput = document.getElementById('profileLastName');
        if (lastNameInput) lastNameInput.value = originalUserData.lastName || userData.lastName || '';
        
        const middleNameInput = document.getElementById('profileMiddleName');
        if (middleNameInput) middleNameInput.value = originalUserData.middleName || userData.middleName || '';
        
        const birthDateInput = document.getElementById('profileBirthDate');
        if (birthDateInput) birthDateInput.value = originalUserData.birthDate || userData.birthDate || '';
        
        const emailInput = document.getElementById('profileEmail');
        if (emailInput) emailInput.value = originalUserData.email || userData.email || '';
        
        const messengerInput = document.getElementById('profileMessenger');
        if (messengerInput) messengerInput.value = originalUserData.messenger || userData.messenger || '';
        
        const phoneInput = document.getElementById('profilePhone');
        if (phoneInput) phoneInput.value = originalUserData.phone || userData.phone || '';
        
        const workPhoneInput = document.getElementById('profileWorkPhone');
        if (workPhoneInput) workPhoneInput.value = originalUserData.workPhone || userData.workPhone || '';
        
        const emergencyInput = document.getElementById('profileEmergencyContact');
        if (emergencyInput) emergencyInput.value = originalUserData.emergencyContact || userData.emergencyContact || '';
        
        const addressInput = document.getElementById('profileAddress');
        if (addressInput) addressInput.value = originalUserData.address || userData.address || '';
        
        const snilsInput = document.getElementById('profileSnils');
        if (snilsInput) snilsInput.value = originalUserData.snils || userData.snils || '';
        
        const positionInput = document.getElementById('profileWorkPosition');
        if (positionInput) positionInput.value = originalUserData.position || userData.position || '';
        
        const departmentInput = document.getElementById('profileWorkDepartment');
        if (departmentInput) departmentInput.value = originalUserData.departmentBadge || userData.departmentBadge || '';
        
        const siteInput = document.getElementById('profileSite');
        if (siteInput) siteInput.value = originalUserData.site || userData.site || '';
        
        const hireDateInput = document.getElementById('profileHireDate');
        if (hireDateInput) hireDateInput.value = originalUserData.hireDate || userData.hireDate || '';
        
        const employeeNumberInput = document.getElementById('profileEmployeeNumber');
        if (employeeNumberInput) employeeNumberInput.value = originalUserData.employeeNumber || userData.employeeNumber || '';
        
        updateProfileSummary(originalUserData);
    }
    
    // Выходим из режима редактирования
    exitEditMode();
    
    originalUserData = null;
}

// ===== ИНТЕРАКТИВНЫЕ ПУЗЫРИ СТАТИСТИКИ =====
function initBubbleStats() {
    // Удаляем все старые обработчики
    const allBubbles = document.querySelectorAll('.bubble');
    allBubbles.forEach(bubble => {
        bubble.removeAttribute('data-bubble-initialized');
        // Клонируем элемент, чтобы удалить все старые обработчики
        const newBubble = bubble.cloneNode(true);
        bubble.parentNode.replaceChild(newBubble, bubble);
    });
    
    // Получаем все пузыри заново
    const bubbles = document.querySelectorAll('.bubble');
    
    if (bubbles.length === 0) {
        return;
    }
    
    bubbles.forEach((bubble, index) => {
        // Устанавливаем стили для кликабельности
        bubble.style.cursor = 'pointer';
        bubble.style.pointerEvents = 'auto';
        bubble.style.zIndex = '10';
        bubble.setAttribute('data-bubble-initialized', 'true');
        
        // Отключаем pointer-events для значения внутри пузыря
        const bubbleValue = bubble.querySelector('.bubble-value');
        if (bubbleValue) {
            bubbleValue.style.pointerEvents = 'none';
        }
        
        // Обработчик клика
        bubble.addEventListener('click', function(e) {
            e.preventDefault();
            e.stopPropagation();
            showBubbleInfo(this);
        });
        
        // Hover эффект - показываем информацию при наведении
        let hoverTimeout;
        bubble.addEventListener('mouseenter', function() {
            // Небольшая задержка перед показом, чтобы избежать мигания
            hoverTimeout = setTimeout(() => {
                showBubbleInfoOnHover(this);
            }, 300);
        });
        
        bubble.addEventListener('mouseleave', function() {
            // Отменяем показ, если мышь ушла
            if (hoverTimeout) {
                clearTimeout(hoverTimeout);
            }
            hideBubbleInfoOnHover();
        });
    });
    
    // Закрытие при клике вне плитки и панели (только один раз)
    if (!window.bubbleCloseHandlerAdded) {
        document.addEventListener('click', function(e) {
            const infoCard = document.getElementById('bubbleInfoCard');
            const infoPanel = document.getElementById('bubbleInfoPanel');
            
            // Закрываем маленькую карточку
            if (infoCard && infoCard.style.display !== 'none' && infoCard.style.opacity !== '0') {
                if (!infoCard.contains(e.target) && !e.target.closest('.bubble') && !e.target.closest('.bubble-value')) {
                    closeBubbleInfo();
                    isInfoCardClicked = false; // Сбрасываем флаг при закрытии
                }
            }
            
            // Закрываем большую панель
            if (infoPanel && infoPanel.classList.contains('visible')) {
                if (!infoPanel.contains(e.target) && !e.target.closest('.bubble') && !e.target.closest('.bubble-value') && !e.target.closest('.bubble-info-panel-close')) {
                    closeBubbleInfoPanel();
                }
            }
        });
        window.bubbleCloseHandlerAdded = true;
    }
}

// Показать информацию о пузыре при наведении
function showBubbleInfoOnHover(bubbleElement) {
    const category = bubbleElement.getAttribute('data-category') || 'Категория';
    const value = bubbleElement.getAttribute('data-value') || '0%';
    const info = bubbleElement.getAttribute('data-info') || 'Информация отсутствует';
    
    const infoCard = document.getElementById('bubbleInfoCard');
    const categoryEl = document.getElementById('bubbleInfoCategory');
    const valueEl = document.getElementById('bubbleInfoValue');
    const textEl = document.getElementById('bubbleInfoText');
    
    if (!infoCard || !categoryEl || !valueEl || !textEl) {
        return;
    }
    
    // Заполняем данные
    categoryEl.textContent = category;
    valueEl.textContent = value;
    textEl.textContent = info;
    
    // Показываем карточку (сначала скрытую для получения размеров)
    infoCard.style.display = 'block';
    infoCard.style.opacity = '0';
    infoCard.style.visibility = 'hidden';
    infoCard.style.transform = 'scale(0.9) translateY(-10px)';
    
    // Ждем отрисовки и позиционируем
    requestAnimationFrame(() => {
        const rect = bubbleElement.getBoundingClientRect();
        const cardRect = infoCard.getBoundingClientRect();
        const scrollY = window.scrollY || window.pageYOffset;
        const scrollX = window.scrollX || window.pageXOffset;
        
        // Позиция справа от пузыря
        let top = rect.top + scrollY + (rect.height / 2) - (cardRect.height / 2);
        let left = rect.right + scrollX + 20;
        
        // Проверка границ экрана
        if (left + cardRect.width > window.innerWidth + scrollX) {
            left = rect.left + scrollX - cardRect.width - 20;
        }
        
        if (top + cardRect.height > window.innerHeight + scrollY) {
            top = window.innerHeight + scrollY - cardRect.height - 20;
        }
        if (top < scrollY) {
            top = scrollY + 20;
        }
        
        // Устанавливаем позицию
        infoCard.style.top = top + 'px';
        infoCard.style.left = left + 'px';
        infoCard.style.visibility = 'visible';
        
        // Анимация появления
        setTimeout(() => {
            infoCard.style.opacity = '1';
            infoCard.style.transform = 'scale(1) translateY(0)';
        }, 10);
    });
}

// Скрыть информацию о пузыре при уходе мыши
function hideBubbleInfoOnHover() {
    const infoCard = document.getElementById('bubbleInfoCard');
    if (infoCard && infoCard.style.display !== 'none') {
        infoCard.style.opacity = '0';
        infoCard.style.transform = 'scale(0.9) translateY(-10px)';
        setTimeout(() => {
            // Скрываем только если это не было вызвано кликом
            if (infoCard.style.opacity === '0') {
                infoCard.style.display = 'none';
            }
        }, 200);
    }
}

// Показать информацию о пузыре (при клике)
function showBubbleInfo(bubbleElement) {
    const category = bubbleElement.getAttribute('data-category') || 'Категория';
    const value = bubbleElement.getAttribute('data-value') || '0%';
    const info = bubbleElement.getAttribute('data-info') || 'Информация отсутствует';
    
    // Показываем большую панель справа
    const infoPanel = document.getElementById('bubbleInfoPanel');
    if (infoPanel) {
        // Определяем, какие данные показывать в зависимости от категории
        updateBubbleInfoPanel(category);
        
        // Показываем панель с анимацией
        infoPanel.classList.add('visible');
        
        // Также показываем маленькую всплывающую карточку для совместимости
        const infoCard = document.getElementById('bubbleInfoCard');
        const categoryEl = document.getElementById('bubbleInfoCategory');
        const valueEl = document.getElementById('bubbleInfoValue');
        const textEl = document.getElementById('bubbleInfoText');
        
        if (infoCard && categoryEl && valueEl && textEl) {
            categoryEl.textContent = category;
            valueEl.textContent = value;
            textEl.textContent = info;
            
            infoCard.style.display = 'block';
            infoCard.style.opacity = '0';
            infoCard.style.visibility = 'hidden';
            infoCard.style.transform = 'scale(0.9) translateY(-10px)';
            
            requestAnimationFrame(() => {
                const rect = bubbleElement.getBoundingClientRect();
                const cardRect = infoCard.getBoundingClientRect();
                const scrollY = window.scrollY || window.pageYOffset;
                const scrollX = window.scrollX || window.pageXOffset;
                
                let top = rect.top + scrollY + (rect.height / 2) - (cardRect.height / 2);
                let left = rect.right + scrollX + 20;
                
                if (left + cardRect.width > window.innerWidth + scrollX) {
                    left = rect.left + scrollX - cardRect.width - 20;
                }
                
                if (top + cardRect.height > window.innerHeight + scrollY) {
                    top = window.innerHeight + scrollY - cardRect.height - 20;
                }
                if (top < scrollY) {
                    top = scrollY + 20;
                }
                
                infoCard.style.top = top + 'px';
                infoCard.style.left = left + 'px';
                infoCard.style.visibility = 'visible';
                
                setTimeout(() => {
                    infoCard.style.opacity = '1';
                    infoCard.style.transform = 'scale(1) translateY(0)';
                }, 10);
            });
        }
    }
}

// Обновить содержимое панели в зависимости от категории
function updateBubbleInfoPanel(category) {
    const infoPanel = document.getElementById('bubbleInfoPanel');
    if (!infoPanel) return;
    
    // Находим все секции
    const sections = infoPanel.querySelectorAll('.bubble-info-section');
    
    // Показываем только нужную секцию, остальные скрываем
    sections.forEach(section => {
        const sectionTitle = section.querySelector('.bubble-info-section-title');
        if (sectionTitle && sectionTitle.textContent === category) {
            // Показываем нужную секцию
            section.style.display = 'block';
            section.style.opacity = '1';
            section.style.transform = 'scale(1)';
            section.style.border = '1px solid rgba(255, 255, 255, 0.2)';
            section.style.borderRadius = 'var(--radius-md)';
            section.style.padding = 'var(--spacing-md)';
            section.style.background = 'rgba(255, 255, 255, 0.08)';
            section.style.marginBottom = 'var(--spacing-lg)';
        } else {
            // Скрываем остальные секции
            section.style.display = 'none';
            section.style.opacity = '0';
            section.style.transform = 'scale(1)';
            section.style.border = 'none';
            section.style.padding = '0';
            section.style.background = 'transparent';
            section.style.marginBottom = '0';
        }
    });
}

// Закрыть информационную панель
function closeBubbleInfoPanel() {
    const infoPanel = document.getElementById('bubbleInfoPanel');
    if (infoPanel) {
        infoPanel.classList.remove('visible');
        
        // Показываем все секции обратно
        const sections = infoPanel.querySelectorAll('.bubble-info-section');
        sections.forEach(section => {
            section.style.display = 'block';
            section.style.opacity = '1';
            section.style.transform = 'scale(1)';
            section.style.border = 'none';
            section.style.padding = '0';
            section.style.background = 'transparent';
            section.style.marginBottom = 'var(--spacing-lg)';
        });
    }
    
    // Также закрываем маленькую карточку
    closeBubbleInfo();
}

// Делаем функцию глобальной
window.closeBubbleInfoPanel = closeBubbleInfoPanel;

// ===== РЕДАКТИРОВАНИЕ ДАННЫХ ПУЗЫРЕЙ =====
let isBubbleEditMode = false;
let originalBubbleData = {};

// Переключить режим редактирования
function toggleBubbleEditMode() {
    isBubbleEditMode = !isBubbleEditMode;
    const infoPanel = document.getElementById('bubbleInfoPanel');
    if (!infoPanel) return;
    
    const editBtn = document.getElementById('bubbleEditBtn');
    const editActions = document.getElementById('bubbleEditActions');
    const values = infoPanel.querySelectorAll('.bubble-info-value');
    const inputs = infoPanel.querySelectorAll('.bubble-info-input');
    
    if (isBubbleEditMode) {
        // Сохраняем оригинальные данные
        originalBubbleData = {};
        values.forEach((value, index) => {
            const input = inputs[index];
            if (input) {
                originalBubbleData[index] = value.textContent;
                input.value = parseInt(value.textContent, 10) || 0;
                value.style.display = 'none';
                input.style.display = 'block';
            }
        });
        
        // Безопасное обновление кнопки вместо innerHTML
        const cancelIcon = document.createElement('span');
        cancelIcon.className = 'edit-icon';
        cancelIcon.textContent = '❌';
        editBtn.textContent = '';
        editBtn.appendChild(cancelIcon);
        editBtn.appendChild(document.createTextNode(' Отменить'));
        if (editActions) editActions.style.display = 'flex';
        infoPanel.classList.add('edit-mode');
    } else {
        // Восстанавливаем оригинальные данные
        values.forEach((value, index) => {
            const input = inputs[index];
            if (input && originalBubbleData[index]) {
                value.textContent = originalBubbleData[index];
                value.style.display = 'block';
                input.style.display = 'none';
            }
        });
        
        // Безопасное обновление кнопки вместо innerHTML
        const editIcon = document.createElement('span');
        editIcon.className = 'edit-icon';
        editIcon.textContent = '✏️';
        editBtn.textContent = '';
        editBtn.appendChild(editIcon);
        editBtn.appendChild(document.createTextNode(' Редактировать'));
        if (editActions) editActions.style.display = 'none';
        infoPanel.classList.remove('edit-mode');
        originalBubbleData = {};
    }
}

// Сохранить изменения пузырей
function saveBubbleChanges() {
    const infoPanel = document.getElementById('bubbleInfoPanel');
    if (!infoPanel) return;
    
    const visibleSection = infoPanel.querySelector('.bubble-info-section[style*="display: block"]');
    if (!visibleSection) return;
    
    const category = visibleSection.getAttribute('data-category');
    const items = visibleSection.querySelectorAll('.bubble-info-item');
    const inputs = visibleSection.querySelectorAll('.bubble-info-input');
    const values = visibleSection.querySelectorAll('.bubble-info-value');
    
    // Обновляем значения в панели
    inputs.forEach((input, index) => {
        const value = values[index];
        if (value && input) {
            const newValue = parseInt(input.value, 10) || 0;
            value.textContent = newValue + '%';
            value.style.display = 'block';
            input.style.display = 'none';
        }
    });
    
    // Обновляем пузыри на графике
    updateBubblesFromPanel(category, items);
    
    // Сохраняем в localStorage
    saveBubbleDataToStorage();
    
    // Выходим из режима редактирования
    toggleBubbleEditMode();
}

// Отменить редактирование
function cancelBubbleEdit() {
    toggleBubbleEditMode();
}

// Обновить пузыри на графике из панели
function updateBubblesFromPanel(category, items) {
    const chartItems = document.querySelectorAll('.bubble-chart-item');
    chartItems.forEach(chartItem => {
        const label = chartItem.querySelector('.bubble-label');
        if (label && label.textContent === category) {
            const chart = chartItem.querySelector('.bubble-chart');
            if (!chart) return;
            
            // Обновляем центральный пузырь (сумма всех значений)
            let total = 0;
            items.forEach(item => {
                const value = item.querySelector('.bubble-info-value');
                if (value) {
                    total += parseInt(value.textContent, 10) || 0;
                }
            });
            const centerBubble = chart.querySelector('.bubble-center');
            if (centerBubble) {
                centerBubble.setAttribute('data-value', total + '%');
                centerBubble.querySelector('.bubble-value').textContent = total + '%';
            }
            
            // Обновляем маленькие пузыри
            const smallBubbles = chart.querySelectorAll('.bubble-small');
            items.forEach((item, index) => {
                if (smallBubbles[index]) {
                    const value = item.querySelector('.bubble-info-value');
                    const label = item.getAttribute('data-label');
                    if (value && label) {
                        const percent = value.textContent;
                        smallBubbles[index].setAttribute('data-value', percent);
                        smallBubbles[index].setAttribute('data-info', label + ': ' + percent);
                        smallBubbles[index].querySelector('.bubble-value').textContent = percent;
                    }
                }
            });
        }
    });
}

// Сохранить данные пузырей в localStorage
function saveBubbleDataToStorage() {
    const bubbleData = {};
    const sections = document.querySelectorAll('.bubble-info-section');
    
    sections.forEach(section => {
        const category = section.getAttribute('data-category');
        const items = section.querySelectorAll('.bubble-info-item');
        bubbleData[category] = {};
        
        items.forEach(item => {
            const label = item.getAttribute('data-label');
            const value = item.querySelector('.bubble-info-value');
            if (label && value) {
                bubbleData[category][label] = value.textContent;
            }
        });
    });
    
    localStorage.setItem('bubbleStatsData', JSON.stringify(bubbleData));
    syncUserSettingsToSupabase();
}

// Загрузить данные пузырей из localStorage
function loadBubbleDataFromStorage() {
    const savedData = localStorage.getItem('bubbleStatsData');
    if (!savedData) return;
    
    try {
        const bubbleData = JSON.parse(savedData);
        const sections = document.querySelectorAll('.bubble-info-section');
        
        sections.forEach(section => {
            const category = section.getAttribute('data-category');
            if (bubbleData[category]) {
                const items = section.querySelectorAll('.bubble-info-item');
                items.forEach(item => {
                    const label = item.getAttribute('data-label');
                    if (bubbleData[category][label]) {
                        const value = item.querySelector('.bubble-info-value');
                        const input = item.querySelector('.bubble-info-input');
                        if (value) {
                            value.textContent = bubbleData[category][label];
                        }
                        if (input) {
                            const numValue = parseInt(bubbleData[category][label]) || 0;
                            input.value = numValue;
                        }
                    }
                });
            }
        });
        
        // Обновляем все графики
        Object.keys(bubbleData).forEach(category => {
            const section = document.querySelector(`.bubble-info-section[data-category="${category}"]`);
            if (section) {
                const items = section.querySelectorAll('.bubble-info-item');
                updateBubblesFromPanel(category, items);
            }
        });
    } catch (e) {
        // Логирование ошибок только в режиме разработки
        if (typeof DEBUG !== 'undefined' && DEBUG) {
            console.error('Ошибка загрузки данных пузырей:', e);
        }
    }
}

// Функция для санитизации пользовательского ввода
function sanitizeInput(input) {
    if (typeof input !== 'string') return '';
    // Удаляем потенциально опасные символы и теги
    return input
        .replace(/[<>]/g, '') // Удаляем угловые скобки
        .replace(/javascript:/gi, '') // Удаляем javascript: протокол
        .replace(/on\w+=/gi, '') // Удаляем обработчики событий
        .trim()
        .substring(0, 100); // Ограничиваем длину
}

// Добавить новый пузырь
function addNewBubble() {
    const infoPanel = document.getElementById('bubbleInfoPanel');
    if (!infoPanel) return;
    
    const visibleSection = infoPanel.querySelector('.bubble-info-section[style*="display: block"]');
    if (!visibleSection) {
        alert('Сначала выберите категорию, кликнув на пузырь');
        return;
    }
    
    const category = visibleSection.getAttribute('data-category');
    if (!category) return;
    
    const labelInput = prompt('Введите название нового пузыря:');
    if (!labelInput) return;
    
    // Санитизация ввода
    const label = sanitizeInput(labelInput);
    if (!label) {
        alert('Название не может быть пустым');
        return;
    }
    
    const valueInput = prompt('Введите значение (0-100):', '0');
    if (!valueInput) return;
    
    // Валидация и санитизация числового значения
    const numValue = parseInt(valueInput, 10);
    if (isNaN(numValue) || numValue < 0 || numValue > 100) {
        alert('Значение должно быть числом от 0 до 100');
        return;
    }
    
    // Добавляем новый элемент в список
    const list = visibleSection.querySelector('.bubble-info-list');
    if (!list) return;
    
    const newItem = document.createElement('li');
    newItem.className = 'bubble-info-item';
    newItem.setAttribute('data-label', label);
    
    // Безопасное создание элементов вместо innerHTML
    const labelSpan = document.createElement('span');
    labelSpan.className = 'bubble-info-label';
    labelSpan.textContent = label;
    
    const valueSpan = document.createElement('span');
    valueSpan.className = 'bubble-info-value';
    valueSpan.textContent = numValue + '%';
    
    const input = document.createElement('input');
    input.type = 'number';
    input.className = 'bubble-info-input';
    input.value = numValue;
    input.min = '0';
    input.max = '100';
    input.style.display = 'none';
    
    newItem.appendChild(labelSpan);
    newItem.appendChild(valueSpan);
    newItem.appendChild(input);
    list.appendChild(newItem);
    
    // Добавляем новый пузырь на график
    addBubbleToChart(category, label, numValue + '%');
    
    // Сохраняем изменения
    saveBubbleDataToStorage();
}

// Добавить пузырь на график
function addBubbleToChart(category, label, value) {
    const chartItems = document.querySelectorAll('.bubble-chart-item');
    chartItems.forEach(chartItem => {
        const chartLabel = chartItem.querySelector('.bubble-label');
        if (chartLabel && chartLabel.textContent === category) {
            const chart = chartItem.querySelector('.bubble-chart');
            if (!chart) return;
            
            // Создаем новый маленький пузырь
            const newBubble = document.createElement('div');
            newBubble.className = 'bubble bubble-small';
            newBubble.setAttribute('data-category', category);
            newBubble.setAttribute('data-value', value);
            newBubble.setAttribute('data-info', label + ': ' + value);
            
            // Определяем позицию (добавляем после существующих)
            const existingSmallBubbles = chart.querySelectorAll('.bubble-small');
            const positions = ['bubble-top', 'bubble-right', 'bubble-bottom'];
            const nextPosition = positions[existingSmallBubbles.length % 3];
            newBubble.classList.add(nextPosition);
            
            // Безопасное создание элемента вместо innerHTML
            const valueSpan = document.createElement('span');
            valueSpan.className = 'bubble-value';
            valueSpan.textContent = value;
            newBubble.appendChild(valueSpan);
            chart.appendChild(newBubble);
            
            // Переинициализируем пузыри
            initBubbleStats();
        }
    });
}

// Делаем функции глобальными
window.toggleBubbleEditMode = toggleBubbleEditMode;
window.saveBubbleChanges = saveBubbleChanges;
window.cancelBubbleEdit = cancelBubbleEdit;
window.addNewBubble = addNewBubble;

// ===== НАСТРОЙКИ ВНЕШНЕГО ВИДА =====

// Инициализация настроек внешнего вида
function initAppearanceSettings() {
    const languageSelect = document.getElementById('languageSelect');
    const themeSelect = document.getElementById('themeSelect');
    
    if (!languageSelect && !themeSelect) {
        return; // Не на странице настроек
    }
    
    // Загружаем сохраненные настройки
    const savedLanguage = localStorage.getItem('appearanceLanguage') || 'ru';
    const savedTheme = localStorage.getItem('appearanceTheme') || 'dark';
    
    if (languageSelect) {
        languageSelect.value = savedLanguage;
    }
    
    if (themeSelect) {
        themeSelect.value = savedTheme;
        // Применяем тему при загрузке
        applyTheme(savedTheme);
    }
}

// Сохранить настройки внешнего вида
function saveAppearanceSettings() {
    const languageSelect = document.getElementById('languageSelect');
    const themeSelect = document.getElementById('themeSelect');
    
    if (!languageSelect || !themeSelect) {
        return;
    }
    
    const language = languageSelect.value;
    const theme = themeSelect.value;
    
    // Сохраняем в localStorage
    localStorage.setItem('appearanceLanguage', language);
    localStorage.setItem('appearanceTheme', theme);
    
    // Применяем тему
    applyTheme(theme);
    
    // Показываем уведомление
    showNotification('Настройки сохранены', 'success');
    
    // Для языка интерфейса (пока только сохранение, полная реализация требует больше работы)
    if (language === 'en') {
        // В будущем здесь можно добавить переключение языка
        // Логирование только в режиме разработки
        if (typeof DEBUG !== 'undefined' && DEBUG) {
            console.log('Language changed to English');
        }
    }
}

// Применить тему
function applyTheme(theme) {
    const html = document.documentElement;
    const body = document.body;
    
    if (theme === 'auto') {
        // Автоматическая тема на основе системных настроек
        const prefersDark = window.matchMedia('(prefers-color-scheme: dark)').matches;
        if (prefersDark) {
            html.classList.remove('day-mode');
            body.classList.remove('day-mode');
        } else {
            html.classList.add('day-mode');
            body.classList.add('day-mode');
        }
        
        // Слушаем изменения системной темы
        window.matchMedia('(prefers-color-scheme: dark)').addEventListener('change', (e) => {
            if (e.matches) {
                html.classList.remove('day-mode');
                body.classList.remove('day-mode');
            } else {
                html.classList.add('day-mode');
                body.classList.add('day-mode');
            }
        });
    } else if (theme === 'light') {
        html.classList.add('day-mode');
        body.classList.add('day-mode');
    } else {
        // dark (по умолчанию)
        html.classList.remove('day-mode');
        body.classList.remove('day-mode');
    }
    
    // Обновляем переключатель темы в навигации, если он есть
    updateThemeToggleLabel(theme === 'light' ? 'light' : 'dark');
}

// Делаем функции глобальными
window.saveAppearanceSettings = saveAppearanceSettings;

// Закрыть информацию о пузыре
function closeBubbleInfo() {
    const infoCard = document.getElementById('bubbleInfoCard');
    if (infoCard) {
        infoCard.style.opacity = '0';
        infoCard.style.transform = 'scale(0.9) translateY(-10px)';
        setTimeout(() => {
            infoCard.style.display = 'none';
        }, 200);
    }
}

// Показать информацию при клике (оставляем для совместимости)
// При клике информация остается видимой до закрытия

// Удалено: функции карусели, календаря и достижений

// Делаем функции доступными глобально
window.logout = logout;
window.toggleUserMenu = toggleUserMenu;
window.toggleMobileMenu = toggleMobileMenu;
window.toggleTheme = toggleTheme;
window.applyTheme = applyTheme;
window.toggleEditMode = toggleEditMode;
window.saveProfile = saveProfile;
window.cancelEdit = cancelEdit;
window.closeBubbleInfo = closeBubbleInfo;
window.showBubbleInfo = showBubbleInfo;
window.initBubbleStats = initBubbleStats;

// Инициализация обработчиков для элементов с inline onclick
function initInlineEventHandlers() {
    // Заменяем inline onclick на addEventListener для лучшей практики
    
    // Переключатель темы
    const themeToggles = document.querySelectorAll('#themeToggle, button.theme-toggle[onclick*="toggleTheme"]');
    themeToggles.forEach(toggle => {
        if (!toggle.dataset.handlerAttached) {
            toggle.removeAttribute('onclick');
            toggle.addEventListener('click', toggleTheme);
            toggle.dataset.handlerAttached = 'true';
        }
    });
    
    // Переключатель меню пользователя
    const userAccountToggle = document.getElementById('userAccountToggle');
    if (userAccountToggle && !userAccountToggle.dataset.handlerAttached) {
        userAccountToggle.removeAttribute('onclick');
        userAccountToggle.addEventListener('click', toggleUserMenu);
        userAccountToggle.dataset.handlerAttached = 'true';
    }
    
    // Переключатель навигационного меню
    const navMenuToggles = document.querySelectorAll('.nav-menu-toggle-btn[onclick*="toggleNavDropdown"], button[onclick*="toggleNavDropdown"]');
    navMenuToggles.forEach(toggle => {
        if (!toggle.dataset.handlerAttached) {
            toggle.removeAttribute('onclick');
            toggle.addEventListener('click', toggleNavDropdown);
            toggle.dataset.handlerAttached = 'true';
        }
    });
    
    // Мобильное меню
    const mobileMenuToggles = document.querySelectorAll('.mobile-menu-toggle[onclick*="toggleMobileMenu"], button[onclick*="toggleMobileMenu"]');
    mobileMenuToggles.forEach(toggle => {
        if (!toggle.dataset.handlerAttached) {
            toggle.removeAttribute('onclick');
            toggle.addEventListener('click', toggleMobileMenu);
            toggle.dataset.handlerAttached = 'true';
        }
    });
    
    // Кнопки выхода
    const logoutButtons = document.querySelectorAll('button[onclick*="logout()"], .user-dropdown-item[onclick*="logout"]');
    logoutButtons.forEach(btn => {
        if (!btn.dataset.handlerAttached) {
            btn.removeAttribute('onclick');
            btn.addEventListener('click', logout);
            btn.dataset.handlerAttached = 'true';
        }
    });
    
    // Кнопки профиля (если они существуют)
    const editProfileBtn = document.getElementById('editProfileBtn');
    if (editProfileBtn && editProfileBtn.hasAttribute('onclick')) {
        editProfileBtn.removeAttribute('onclick');
        editProfileBtn.addEventListener('click', toggleEditMode);
    }
    
    const saveProfileBtn = document.getElementById('saveProfileBtn');
    if (saveProfileBtn && !saveProfileBtn.dataset.handlerAttached) {
        saveProfileBtn.removeAttribute('onclick');
        saveProfileBtn.addEventListener('click', saveProfile);
        saveProfileBtn.dataset.handlerAttached = 'true';
    }
    
    const cancelEditBtn = document.getElementById('cancelEditBtn');
    if (cancelEditBtn && cancelEditBtn.hasAttribute('onclick')) {
        cancelEditBtn.removeAttribute('onclick');
        cancelEditBtn.addEventListener('click', cancelEdit);
    }
    
    // Кнопки панели пузырей
    const bubbleInfoCloseBtns = document.querySelectorAll('.bubble-info-panel-close[onclick*="closeBubbleInfoPanel"], .bubble-info-close[onclick*="closeBubbleInfo"]');
    bubbleInfoCloseBtns.forEach(btn => {
        if (!btn.dataset.handlerAttached) {
            btn.removeAttribute('onclick');
            if (btn.onclick && btn.onclick.toString().includes('closeBubbleInfoPanel')) {
                btn.addEventListener('click', closeBubbleInfoPanel);
            } else {
                btn.addEventListener('click', closeBubbleInfo);
            }
            btn.dataset.handlerAttached = 'true';
        }
    });
    
    // Кнопки редактирования пузырей
    const bubbleEditBtns = document.querySelectorAll('button[onclick*="toggleBubbleEditMode"]');
    bubbleEditBtns.forEach(btn => {
        if (!btn.dataset.handlerAttached && typeof toggleBubbleEditMode === 'function') {
            btn.removeAttribute('onclick');
            btn.addEventListener('click', toggleBubbleEditMode);
            btn.dataset.handlerAttached = 'true';
        }
    });
    
    const addBubbleBtns = document.querySelectorAll('button[onclick*="addNewBubble"]');
    addBubbleBtns.forEach(btn => {
        if (!btn.dataset.handlerAttached && typeof addNewBubble === 'function') {
            btn.removeAttribute('onclick');
            btn.addEventListener('click', addNewBubble);
            btn.dataset.handlerAttached = 'true';
        }
    });
    
    const saveBubbleBtns = document.querySelectorAll('button[onclick*="saveBubbleChanges"]');
    saveBubbleBtns.forEach(btn => {
        if (!btn.dataset.handlerAttached && typeof saveBubbleChanges === 'function') {
            btn.removeAttribute('onclick');
            btn.addEventListener('click', saveBubbleChanges);
            btn.dataset.handlerAttached = 'true';
        }
    });
    
    const cancelBubbleBtns = document.querySelectorAll('button[onclick*="cancelBubbleEdit"]');
    cancelBubbleBtns.forEach(btn => {
        if (!btn.dataset.handlerAttached && typeof cancelBubbleEdit === 'function') {
            btn.removeAttribute('onclick');
            btn.addEventListener('click', cancelBubbleEdit);
            btn.dataset.handlerAttached = 'true';
        }
    });
    
    // Кнопки задач (если они существуют)
    const openTaskModalBtns = document.querySelectorAll('button[onclick*="openTaskModal"]');
    openTaskModalBtns.forEach(btn => {
        if (!btn.dataset.handlerAttached && typeof openTaskModal === 'function') {
            btn.removeAttribute('onclick');
            btn.addEventListener('click', openTaskModal);
            btn.dataset.handlerAttached = 'true';
        }
    });
    
    const closeTaskModalBtns = document.querySelectorAll('button[onclick*="closeTaskModal"]');
    closeTaskModalBtns.forEach(btn => {
        if (!btn.dataset.handlerAttached && typeof closeTaskModal === 'function') {
            btn.removeAttribute('onclick');
            btn.addEventListener('click', closeTaskModal);
            btn.dataset.handlerAttached = 'true';
        }
    });
    
    // Кнопка сохранения настроек внешнего вида
    const saveAppearanceBtns = document.querySelectorAll('button[onclick*="saveAppearanceSettings"]');
    saveAppearanceBtns.forEach(btn => {
        if (!btn.dataset.handlerAttached && typeof saveAppearanceSettings === 'function') {
            btn.removeAttribute('onclick');
            btn.addEventListener('click', saveAppearanceSettings);
            btn.dataset.handlerAttached = 'true';
        }
    });
}

// Синхронизация данных профиля
function syncProfileData() {
    const userDataStr = localStorage.getItem('userData');
    if (!userDataStr) return;
    
    let userData;
    try {
        userData = JSON.parse(userDataStr);
    } catch (e) {
        if (typeof DEBUG !== 'undefined' && DEBUG) {
            console.error('Ошибка парсинга userData:', e);
        }
        return;
    }
    
    initUserAccount();
    
    if (document.querySelector('.profile-main-card')) {
        updateProfileHeader(userData);
        updateProfileSummary(userData);
    }
}

// Данные категорий для стопки карточек (база знаний)
var STACK_CATEGORIES = {
    safety: {
        icon: '🛡️',
        title: 'Техника безопасности',
        subtitle: '24 материала • базовый и обязательный раздел',
        description: 'Правила безопасности при работе в лесных массивах: СИЗ, работа с техникой, действия в нештатных ситуациях и ежегодная аттестация.',
        topics: ['Регламент ТБ в лесу', 'Средства индивидуальной защиты', 'Работа с бензопилой и техникой', 'Первая помощь на участке', 'Итоговые тесты и чек-листы'],
        scrollTarget: '#kbPopular',
        extraLink: 'learning-center.html'
    },
    tools: {
        icon: '🔧',
        title: 'Работа с инструментами',
        subtitle: '18 материалов • практические инструкции',
        description: 'Руководства по безопасному использованию ручного и механизированного инструмента, обслуживанию и учёту на складе.',
        topics: ['Бензопила: техника и ТБ', 'Электроинструмент', 'Влагомер и измерения', 'Уход и хранение', 'Журнал выдачи инструмента'],
        scrollTarget: '#kbPopular'
    },
    reforestation: {
        icon: '🌲',
        title: 'Лесовосстановление',
        subtitle: '32 материала • методы восстановления леса',
        description: 'Методы и техники восстановления лесных массивов: планирование посадок, выбор пород, уход за молодняком и отчётность по участкам.',
        topics: ['Посадка саженцев', 'Подготовка почвы', 'Сезонные работы', 'Уход за молодыми насаждениями', 'Контроль приживаемости'],
        scrollTarget: '#kbPopular',
        extraLink: 'course-detail.html?id=planting'
    },
    ecology: {
        icon: '🌿',
        title: 'Экология и охрана природы',
        subtitle: '28 материалов • экологические нормы',
        description: 'Экологические требования, охрана биоразнообразия, мониторинг водных объектов и устойчивое лесопользование.',
        topics: ['Экологическое законодательство', 'Охраняемые виды', 'Мониторинг среды', 'Карантинные зоны', 'Отчёты для надзорных органов'],
        scrollTarget: '#kbPopular'
    },
    regulations: {
        icon: '📜',
        title: 'Нормативные документы',
        subtitle: '45 материалов • законы и стандарты',
        description: 'Актуальные законы, регламенты, ГОСТ и внутренние стандарты компании для работы в лесном хозяйстве.',
        topics: ['Лесной кодекс и подзаконные акты', 'ГОСТ на посадочный материал', 'Внутренние регламенты ЛесХоз', 'Шаблоны актов и журналов', 'Архив изменений'],
        scrollTarget: '#kbPopular',
        extraLink: 'tools-documents.html'
    },
    interactive: {
        icon: '🎯',
        title: 'Интерактивные инструкции',
        subtitle: '12 материалов • гайды и симуляторы',
        description: 'Пошаговые интерактивные гайды, видеоуроки и симуляторы для отработки навыков без отрыва от работы.',
        topics: ['Гайд: посадка саженцев', 'Видео: бензопила', 'Симулятор ТБ', 'Интерактивные тесты', 'Сценарии для бригад'],
        scrollTarget: '#interactive'
    }
};

var stackModalOriginCard = null;
var stackModalAnimating = false;
var STACK_MODAL_ANIM_MS = 480;

function setStackModalTransformOrigin(modal, originEl) {
    var content = modal.querySelector('.modal-content');
    if (!content) return;
    if (!originEl) {
        content.style.transformOrigin = '50% 75%';
        return;
    }
    var cardRect = originEl.getBoundingClientRect();
    var contentRect = content.getBoundingClientRect();
    if (!contentRect.width || !contentRect.height) {
        content.style.transformOrigin = '50% 75%';
        return;
    }
    var ox = ((cardRect.left + cardRect.width / 2) - contentRect.left) / contentRect.width * 100;
    var oy = ((cardRect.top + cardRect.height / 2) - contentRect.top) / contentRect.height * 100;
    content.style.transformOrigin = Math.max(0, Math.min(100, ox)) + '% ' + Math.max(0, Math.min(100, oy)) + '%';
}

function openStackCategoryModal(categoryId, originCard) {
    var modal = document.getElementById('stackCategoryModal');
    var data = STACK_CATEGORIES[categoryId];
    if (!modal || !data || stackModalAnimating) return;

    var iconEl = document.getElementById('stackModalIcon');
    var titleEl = document.getElementById('stackModalTitle');
    var subtitleEl = document.getElementById('stackModalSubtitle');
    var descEl = document.getElementById('stackModalDescription');
    var topicsEl = document.getElementById('stackModalTopics');
    var goBtn = document.getElementById('stackModalGoBtn');
    var extraLinkBtn = document.getElementById('stackModalExtraLink');

    if (iconEl) iconEl.textContent = data.icon;
    if (titleEl) titleEl.textContent = data.title;
    if (subtitleEl) subtitleEl.textContent = data.subtitle;
    if (descEl) descEl.textContent = data.description;
    if (topicsEl) {
        topicsEl.innerHTML = '';
        var topics = (typeof KnowledgeContent !== 'undefined' && KnowledgeContent.getTopics)
            ? KnowledgeContent.getTopics(categoryId)
            : (data.topics || []).map(function(t) {
                return typeof t === 'string' ? { id: t, title: t, type: 'article' } : t;
            });
        topics.forEach(function(topicItem, index) {
            var li = document.createElement('li');
            var btn = document.createElement('button');
            btn.type = 'button';
            btn.className = 'stack-topic-btn';
            btn.setAttribute('data-category', categoryId);
            btn.setAttribute('data-topic-id', topicItem.id || ('topic-' + index));
            var typeIcon = { interactive: '▶', checklist: '☑', course: '🎓', link: '🔗', article: '📄' };
            btn.innerHTML = '<span class="stack-topic-btn-icon" aria-hidden="true">' + (typeIcon[topicItem.type] || '▶') + '</span>' +
                '<span class="stack-topic-btn-text">' + escapeHtml(topicItem.title) + '</span>' +
                '<span class="stack-topic-btn-arrow" aria-hidden="true">→</span>';
            btn.addEventListener('click', function(e) {
                e.preventDefault();
                e.stopPropagation();
                openStackTopicModal(categoryId, topicItem.id || ('topic-' + index));
            });
            li.appendChild(btn);
            topicsEl.appendChild(li);
        });
    }
    if (goBtn) {
        goBtn.onclick = function() {
            closeStackCategoryModal();
            filterKbArticlesByCategory(categoryId);
            if (data.scrollTarget) {
                var target = document.querySelector(data.scrollTarget);
                if (target) target.scrollIntoView({ behavior: 'smooth', block: 'start' });
            }
            if (typeof showNotification === 'function') {
                showNotification('Материалы раздела «' + data.title + '»', 'info');
            }
        };
    }
    if (extraLinkBtn) {
        if (data.extraLink) {
            extraLinkBtn.href = data.extraLink;
            extraLinkBtn.style.display = 'inline-flex';
            extraLinkBtn.textContent = data.extraLink.indexOf('learning') >= 0 ? 'Учебный центр' : 'Дополнительно';
        } else {
            extraLinkBtn.style.display = 'none';
        }
    }

    stackModalOriginCard = originCard || document.querySelector('.stack-card.active');

    modal.classList.remove('is-closing', 'is-open');
    modal.classList.add('is-opening');
    modal.style.display = 'flex';
    modal.setAttribute('aria-hidden', 'false');
    document.body.style.overflow = 'hidden';

    requestAnimationFrame(function() {
        setStackModalTransformOrigin(modal, stackModalOriginCard);
        requestAnimationFrame(function() {
            modal.classList.remove('is-opening');
            modal.classList.add('is-open');
        });
    });
}

function closeStackCategoryModal() {
    closeStackTopicModal();
    var modal = document.getElementById('stackCategoryModal');
    if (!modal) return;

    var reducedMotion = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (!modal.classList.contains('is-open') || reducedMotion) {
        modal.style.display = 'none';
        modal.classList.remove('is-opening', 'is-open', 'is-closing');
        modal.setAttribute('aria-hidden', 'true');
        document.body.style.overflow = '';
        stackModalAnimating = false;
        return;
    }

    if (stackModalAnimating) return;
    stackModalAnimating = true;

    setStackModalTransformOrigin(modal, stackModalOriginCard);
    modal.classList.remove('is-open');
    modal.classList.add('is-closing');

    setTimeout(function() {
        modal.style.display = 'none';
        modal.classList.remove('is-closing');
        modal.setAttribute('aria-hidden', 'true');
        document.body.style.overflow = '';
        stackModalAnimating = false;
        var content = modal.querySelector('.modal-content');
        if (content) content.style.transformOrigin = '';
    }, STACK_MODAL_ANIM_MS);
}

function initStackCategoryModal() {
    var modal = document.getElementById('stackCategoryModal');
    if (!modal) return;

    var closeBtn = document.getElementById('stackModalClose');
    var closeBtn2 = document.getElementById('stackModalCloseBtn');

    if (closeBtn) closeBtn.addEventListener('click', closeStackCategoryModal);
    if (closeBtn2) closeBtn2.addEventListener('click', closeStackCategoryModal);

    modal.addEventListener('click', function(e) {
        if (e.target === modal) closeStackCategoryModal();
    });

    document.addEventListener('keydown', function(e) {
        if (e.key !== 'Escape') return;
        var topicModal = document.getElementById('stackTopicModal');
        if (topicModal && topicModal.classList.contains('is-open')) return;
        if (modal.classList.contains('is-open')) closeStackCategoryModal();
    });

    initStackTopicModal();
    initKnowledgeBasePage();
}

var stackTopicState = { categoryId: null, topicId: null, stepIndex: 0 };

function getKbChecklistKey(topicId) {
    return 'kb_checklist_' + topicId;
}

function loadKbChecklist(topicId) {
    try {
        var raw = localStorage.getItem(getKbChecklistKey(topicId));
        return raw ? JSON.parse(raw) : {};
    } catch (e) { return {}; }
}

function saveKbChecklist(topicId, map) {
    try { localStorage.setItem(getKbChecklistKey(topicId), JSON.stringify(map)); } catch (e) {}
}

function filterKbArticlesByCategory(categoryId) {
    var list = document.getElementById('kbArticlesList');
    if (!list) return;
    var cards = list.querySelectorAll('.card');
    var labels = {
        safety: 'техника безопасности',
        tools: 'инструмент',
        reforestation: 'лесовосстановление',
        ecology: 'экология',
        regulations: 'регламент',
        interactive: 'интерактив'
    };
    var needle = (labels[categoryId] || categoryId || '').toLowerCase();
    cards.forEach(function(card) {
        var caption = (card.querySelector('.text-caption') || {}).textContent || '';
        var text = (card.textContent || '').toLowerCase();
        var match = !needle || text.indexOf(needle) >= 0 || caption.toLowerCase().indexOf(needle) >= 0;
        card.style.display = match ? '' : 'none';
        if (match) card.classList.add('kb-article-highlight');
        else card.classList.remove('kb-article-highlight');
    });
}

function openStackTopicModal(categoryId, topicId) {
    var modal = document.getElementById('stackTopicModal');
    if (!modal || typeof KnowledgeContent === 'undefined') return;
    var topic = KnowledgeContent.getTopic(categoryId, topicId);
    if (!topic) return;

    stackTopicState.categoryId = categoryId;
    stackTopicState.topicId = topicId;
    stackTopicState.stepIndex = 0;

    var cat = STACK_CATEGORIES[categoryId] || {};
    var titleEl = document.getElementById('stackTopicTitle');
    var breadcrumbEl = document.getElementById('stackTopicBreadcrumb');
    var bodyEl = document.getElementById('stackTopicBody');
    var actionsEl = document.getElementById('stackTopicActions');

    if (breadcrumbEl) breadcrumbEl.textContent = (cat.title || categoryId) + ' → ' + topic.title;
    if (titleEl) titleEl.textContent = topic.title;
    if (bodyEl) bodyEl.innerHTML = renderStackTopicBody(topic);
    if (actionsEl) actionsEl.innerHTML = renderStackTopicActions(topic, categoryId);

    bindStackTopicInteractions(topic);

    modal.classList.remove('is-closing');
    modal.classList.add('is-open');
    modal.style.display = 'flex';
    modal.setAttribute('aria-hidden', 'false');
    document.body.style.overflow = 'hidden';
}

function closeStackTopicModal() {
    var modal = document.getElementById('stackTopicModal');
    if (!modal) return;
    modal.classList.remove('is-open');
    modal.style.display = 'none';
    modal.setAttribute('aria-hidden', 'true');
    var catModal = document.getElementById('stackCategoryModal');
    if (!catModal || !catModal.classList.contains('is-open')) {
        document.body.style.overflow = '';
    }
}

function renderStackTopicBody(topic) {
    var html = '';
    if (topic.lead) html += '<p class="stack-topic-lead">' + escapeHtml(topic.lead) + '</p>';
    (topic.paragraphs || []).forEach(function(p) {
        html += '<p class="stack-topic-paragraph">' + escapeHtml(p) + '</p>';
    });

    if (topic.type === 'interactive' && topic.steps && topic.steps.length) {
        html += '<div class="stack-topic-steps" id="stackTopicSteps">';
        topic.steps.forEach(function(step, i) {
            html += '<div class="stack-topic-step' + (i === 0 ? ' is-active' : '') + '" data-step="' + i + '">' +
                '<h4 class="stack-topic-step-title">' + escapeHtml(step.title) + '</h4>' +
                '<p class="stack-topic-step-text">' + escapeHtml(step.text) + '</p></div>';
        });
        html += '<div class="stack-topic-step-nav">' +
            '<button type="button" class="btn btn-ghost btn-small" id="stackTopicPrevBtn" disabled>← Назад</button>' +
            '<span class="stack-topic-step-counter" id="stackTopicStepCounter">1 / ' + topic.steps.length + '</span>' +
            '<button type="button" class="btn btn-primary btn-small" id="stackTopicNextBtn">' +
            (topic.steps.length > 1 ? 'Далее →' : 'Готово') + '</button></div></div>';
    }

    if (topic.type === 'checklist' && topic.checklist && topic.checklist.length) {
        var saved = loadKbChecklist(topic.id);
        html += '<ul class="stack-topic-checklist" id="stackTopicChecklist">';
        topic.checklist.forEach(function(item) {
            var checked = !!saved[item.id];
            html += '<li class="stack-topic-check-item' + (checked ? ' is-checked' : '') + '">' +
                '<label><input type="checkbox" data-check-id="' + escapeHtml(item.id) + '"' + (checked ? ' checked' : '') + '> ' +
                '<span>' + escapeHtml(item.text) + '</span></label></li>';
        });
        html += '</ul>';
        html += '<p class="text-caption text-secondary" id="stackTopicCheckProgress"></p>';
    }

    return html;
}

function renderStackTopicActions(topic, categoryId) {
    var html = '';
    if (topic.courseId) {
        var lessonUrl = 'course-lesson.html?id=' + encodeURIComponent(topic.courseId) + '&module=' + (topic.moduleIndex || 0);
        var detailUrl = 'course-detail.html?id=' + encodeURIComponent(topic.courseId);
        html += '<a href="' + lessonUrl + '" class="btn btn-primary">' + escapeHtml(topic.actionLabel || 'Открыть урок') + '</a>';
        html += '<a href="' + detailUrl + '" class="btn btn-secondary">Курс целиком</a>';
    }
    if (topic.url) {
        html += '<a href="' + escapeHtml(topic.url) + '" class="btn btn-primary" target="_blank" rel="noopener noreferrer">' +
            escapeHtml(topic.actionLabel || 'Открыть материал') + '</a>';
    }
    if (topic.pageLink) {
        html += '<a href="' + escapeHtml(topic.pageLink) + '" class="btn btn-secondary">' +
            escapeHtml(topic.actionLabel || 'Перейти') + '</a>';
    }
    if (topic.articleId) {
        html += '<button type="button" class="btn btn-ghost" data-kb-article="' + escapeHtml(topic.articleId) + '">Найти в материалах</button>';
    }
    html += '<button type="button" class="btn btn-ghost" id="stackTopicBackBtn">← К разделу</button>';
    return html;
}

function bindStackTopicInteractions(topic) {
    var steps = topic.steps || [];
    if (topic.type === 'interactive' && steps.length) {
        var prevBtn = document.getElementById('stackTopicPrevBtn');
        var nextBtn = document.getElementById('stackTopicNextBtn');
        var counter = document.getElementById('stackTopicStepCounter');
        function showStep(idx) {
            stackTopicState.stepIndex = idx;
            document.querySelectorAll('.stack-topic-step').forEach(function(el) {
                el.classList.toggle('is-active', parseInt(el.getAttribute('data-step'), 10) === idx);
            });
            if (prevBtn) prevBtn.disabled = idx <= 0;
            if (nextBtn) nextBtn.textContent = idx >= steps.length - 1 ? 'Готово ✓' : 'Далее →';
            if (counter) counter.textContent = (idx + 1) + ' / ' + steps.length;
        }
        if (prevBtn) prevBtn.onclick = function() { if (stackTopicState.stepIndex > 0) showStep(stackTopicState.stepIndex - 1); };
        if (nextBtn) nextBtn.onclick = function() {
            if (stackTopicState.stepIndex < steps.length - 1) showStep(stackTopicState.stepIndex + 1);
            else if (typeof showNotification === 'function') showNotification('Шаги пройдены', 'success');
        };
    }

    if (topic.type === 'checklist') {
        var list = document.getElementById('stackTopicChecklist');
        var progressEl = document.getElementById('stackTopicCheckProgress');
        function updateCheckProgress() {
            if (!list || !progressEl) return;
            var boxes = list.querySelectorAll('input[type="checkbox"]');
            var done = 0;
            boxes.forEach(function(cb) { if (cb.checked) done++; });
            progressEl.textContent = 'Отмечено: ' + done + ' из ' + boxes.length;
        }
        if (list) {
            list.querySelectorAll('input[type="checkbox"]').forEach(function(cb) {
                cb.addEventListener('change', function() {
                    var map = loadKbChecklist(topic.id);
                    map[cb.getAttribute('data-check-id')] = cb.checked;
                    saveKbChecklist(topic.id, map);
                    cb.closest('.stack-topic-check-item').classList.toggle('is-checked', cb.checked);
                    updateCheckProgress();
                });
            });
            updateCheckProgress();
        }
    }

    var backBtn = document.getElementById('stackTopicBackBtn');
    if (backBtn) backBtn.onclick = closeStackTopicModal;

    document.querySelectorAll('[data-kb-article]').forEach(function(btn) {
        btn.addEventListener('click', function() {
            closeStackTopicModal();
            closeStackCategoryModal();
            filterKbArticlesByCategory(stackTopicState.categoryId);
            var target = document.getElementById('kbPopular');
            if (target) target.scrollIntoView({ behavior: 'smooth' });
        });
    });
}

function initStackTopicModal() {
    var modal = document.getElementById('stackTopicModal');
    if (!modal || modal.dataset.bound === '1') return;
    modal.dataset.bound = '1';
    var closeBtn = document.getElementById('stackTopicClose');
    if (closeBtn) closeBtn.addEventListener('click', closeStackTopicModal);
    modal.addEventListener('click', function(e) {
        if (e.target === modal) closeStackTopicModal();
    });
    document.addEventListener('keydown', function(e) {
        if (e.key === 'Escape' && modal.classList.contains('is-open')) closeStackTopicModal();
    });
}

function initKnowledgeBasePage() {
    if (window.__kbPageInit) return;
    window.__kbPageInit = true;

    function openCategoryFromHash() {
        var hash = (window.location.hash || '').replace('#', '');
        if (!hash || !STACK_CATEGORIES[hash]) return;
        var card = document.querySelector('.stack-card[data-category="' + hash + '"]');
        openStackCategoryModal(hash, card);
    }

    if (window.location.hash) {
        setTimeout(openCategoryFromHash, 600);
    }
    window.addEventListener('hashchange', openCategoryFromHash);

    document.querySelectorAll('a[href^="#"]').forEach(function(link) {
        var href = link.getAttribute('href');
        if (!href || href.length < 2) return;
        var id = href.slice(1);
        if (!STACK_CATEGORIES[id]) return;
        link.addEventListener('click', function(e) {
            e.preventDefault();
            var card = document.querySelector('.stack-card[data-category="' + id + '"]');
            if (card) card.click();
            else openStackCategoryModal(id, null);
            history.replaceState(null, '', '#' + id);
        });
    });

    var searchInput = document.getElementById('kbSearchInput');
    if (searchInput) {
        searchInput.addEventListener('input', function() {
            var q = searchInput.value.trim().toLowerCase();
            var list = document.getElementById('kbArticlesList');
            if (!list) return;
            list.querySelectorAll('.card').forEach(function(card) {
                var text = (card.textContent || '').toLowerCase();
                card.style.display = !q || text.indexOf(q) >= 0 ? '' : 'none';
            });
        });
    }
}

// ===== macOS-модалки (общие) =====
var macModalState = { animating: false, origin: null, ms: 480 };

function setMacModalOrigin(modal, originEl) {
    var content = modal.querySelector('.modal-content');
    if (!content) return;
    if (!originEl) {
        content.style.transformOrigin = '50% 75%';
        return;
    }
    var o = originEl.getBoundingClientRect();
    var c = content.getBoundingClientRect();
    if (!c.width || !c.height) {
        content.style.transformOrigin = '50% 75%';
        return;
    }
    var ox = ((o.left + o.width / 2) - c.left) / c.width * 100;
    var oy = ((o.top + o.height / 2) - c.top) / c.height * 100;
    content.style.transformOrigin = Math.max(0, Math.min(100, ox)) + '% ' + Math.max(0, Math.min(100, oy)) + '%';
}

function openMacModal(modal, originEl) {
    if (!modal || macModalState.animating) return;
    macModalState.origin = originEl || null;
    modal.classList.remove('is-closing', 'is-open');
    modal.classList.add('is-opening');
    modal.style.display = 'flex';
    modal.setAttribute('aria-hidden', 'false');
    document.body.style.overflow = 'hidden';
    requestAnimationFrame(function() {
        setMacModalOrigin(modal, macModalState.origin);
        requestAnimationFrame(function() {
            modal.classList.remove('is-opening');
            modal.classList.add('is-open');
        });
    });
}

function closeMacModal(modal) {
    if (!modal) return;
    var reduced = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (!modal.classList.contains('is-open') || reduced) {
        modal.style.display = 'none';
        modal.classList.remove('is-opening', 'is-open', 'is-closing');
        modal.setAttribute('aria-hidden', 'true');
        document.body.style.overflow = '';
        macModalState.animating = false;
        return;
    }
    if (macModalState.animating) return;
    macModalState.animating = true;
    setMacModalOrigin(modal, macModalState.origin);
    modal.classList.remove('is-open');
    modal.classList.add('is-closing');
    setTimeout(function() {
        modal.style.display = 'none';
        modal.classList.remove('is-closing');
        modal.setAttribute('aria-hidden', 'true');
        document.body.style.overflow = '';
        macModalState.animating = false;
        var content = modal.querySelector('.modal-content');
        if (content) content.style.transformOrigin = '';
    }, macModalState.ms);
}

function bindMacModal(modal, closeSelectors) {
    if (!modal) return;
    (closeSelectors || []).forEach(function(sel) {
        var el = typeof sel === 'string' ? document.querySelector(sel) : sel;
        if (el) el.addEventListener('click', function() { closeMacModal(modal); });
    });
    modal.addEventListener('click', function(e) {
        if (e.target === modal) closeMacModal(modal);
    });
}

// ===== Реестр сотрудников (карточки с фото) =====
var EMPLOYEE_DEPT_LABELS = {
    forestry: 'Лесное хозяйство',
    ecology: 'Экология',
    reforestation: 'Лесовосстановление',
    administration: 'Администрация',
    safety: 'Техника безопасности'
};

var EMPLOYEES_REGISTRY_SEED = [
    { id: '001', firstName: 'Петр', lastName: 'Иванов', middleName: 'Сергеевич', position: 'Руководитель отдела', department: 'forestry', email: 'petr.ivanov@leshoz.ru', phone: '+7 (999) 123-45-67', status: 'На смене', statusClass: 'badge-success', hireDate: '12.03.2015', site: 'Участок «Северный»', bio: 'Курирует лесные работы и бригады на северных участках.' },
    { id: '002', firstName: 'Мария', lastName: 'Сидорова', middleName: 'Александровна', position: 'Эколог', department: 'ecology', email: 'maria.sidorova@leshoz.ru', phone: '+7 (999) 234-56-78', status: 'В офисе', statusClass: 'badge-primary', hireDate: '08.06.2019', site: 'Лаборатория', bio: 'Ведёт экологический мониторинг и отчётность.' },
    { id: '003', firstName: 'Алексей', lastName: 'Козлов', middleName: 'Николаевич', position: 'Лесник', department: 'forestry', email: 'alexey.kozlov@leshoz.ru', phone: '+7 (999) 345-67-89', status: 'На участке', statusClass: 'badge-success', hireDate: '21.09.2020', site: 'Участок «Западная роща»', bio: 'Ответственный за уход и рубки на закреплённом участке.' },
    { id: '004', firstName: 'Наталья', lastName: 'Волкова', middleName: 'Игоревна', position: 'Бухгалтер', department: 'administration', email: 'natalya.volkova@leshoz.ru', phone: '+7 (999) 456-78-90', status: 'В офисе', statusClass: 'badge-primary', hireDate: '03.02.2017', site: 'Офис', bio: 'Ведение финансовой отчётности и документооборота.' },
    { id: '005', firstName: 'Дмитрий', lastName: 'Морозов', middleName: 'Владимирович', position: 'Инженер по ТБ', department: 'safety', email: 'dmitry.morozov@leshoz.ru', phone: '+7 (999) 567-89-01', status: 'Командировка', statusClass: 'badge-warning', hireDate: '15.11.2016', site: 'Выездной', bio: 'Проверки техники безопасности и обучение бригад.' },
    { id: '006', firstName: 'Елена', lastName: 'Орлова', middleName: 'Петровна', position: 'Эколог', department: 'ecology', email: 'elena.orlova@leshoz.ru', phone: '+7 (999) 678-90-12', status: 'На участке', statusClass: 'badge-success', hireDate: '30.04.2021', site: 'Участок «Южная долина»', bio: 'Полевые обследования и контроль состояния леса.' },
    { id: '007', firstName: 'Игорь', lastName: 'Семенов', middleName: 'Андреевич', position: 'Специалист по посадкам', department: 'reforestation', email: 'igor.semenov@leshoz.ru', phone: '+7 (999) 789-01-23', status: 'На участке', statusClass: 'badge-success', hireDate: '10.05.2018', site: 'Участок «Восточный»', bio: 'Организация посадочных кампаний и учёт саженцев.' },
    { id: '008', firstName: 'Сергей', lastName: 'Петров', middleName: 'Михайлович', position: 'HR-менеджер', department: 'administration', email: 'sergey.petrov@leshoz.ru', phone: '+7 (999) 890-12-34', status: 'В офисе', statusClass: 'badge-primary', hireDate: '22.08.2014', site: 'Офис', bio: 'Подбор персонала и кадровый учёт.' },
    { id: '009', firstName: 'Анна', lastName: 'Лебедева', middleName: 'Олеговна', position: 'Лесничий', department: 'forestry', email: 'anna.lebedeva@leshoz.ru', phone: '+7 (999) 901-23-45', status: 'На смене', statusClass: 'badge-success', hireDate: '14.01.2022', site: 'Участок «Центральный»', bio: 'Ведение лесничества и планирование работ.' },
    { id: '010', firstName: 'Олег', lastName: 'Новиков', middleName: 'Иванович', position: 'Техник', department: 'reforestation', email: 'oleg.novikov@leshoz.ru', phone: '+7 (999) 012-34-56', status: 'В офисе', statusClass: 'badge-primary', hireDate: '05.07.2023', site: 'Склад №2', bio: 'Обслуживание посадочной техники и инвентаря.' }
];

function employeeFullName(emp) {
    return [emp.lastName, emp.firstName, emp.middleName].filter(Boolean).join(' ');
}

function employeeInitials(emp) {
    var a = (emp.firstName || '').charAt(0);
    var b = (emp.lastName || '').charAt(0);
    return (a + b).toUpperCase() || '??';
}

function employeePhotoUrl(emp) {
    if (emp.photoUrl) return emp.photoUrl;
    var name = encodeURIComponent(emp.firstName + '+' + emp.lastName);
    return 'https://ui-avatars.com/api/?name=' + name + '&background=1A2E1F&color=E8EDEA&size=256&bold=true&format=png';
}

function _loadRegistryLocal(storageKey, seedArray) {
    try {
        var raw = localStorage.getItem(storageKey);
        if (raw) {
            var parsed = JSON.parse(raw);
            if (Array.isArray(parsed) && parsed.length) return parsed;
        }
    } catch (e) {}
    return seedArray.map(function(item) { return Object.assign({}, item); });
}

function loadRegistryAsync(storageKey, seedArray, fetchFn, callback) {
    var local = _loadRegistryLocal(storageKey, seedArray);
    if (typeof callback !== 'function') return local;
    if (typeof window.LeshozDB !== 'undefined' && LeshozDB.isEnabled()) {
        fetchFn().then(function(data) {
            var rows = Array.isArray(data) ? data : [];
            try { localStorage.setItem(storageKey, JSON.stringify(rows)); } catch (e) {}
            callback(rows);
        }).catch(function(err) {
            if (typeof DEBUG !== 'undefined' && DEBUG) console.warn('DB load:', err);
            callback(local);
        });
    } else {
        callback(local);
    }
}

function refreshRegistryList(storageKey, seedArray, fetchFn) {
    return new Promise(function(resolve) {
        loadRegistryAsync(storageKey, seedArray, fetchFn, resolve);
    });
}

function saveRegistryAsync(storageKey, list, saveFn) {
    try { localStorage.setItem(storageKey, JSON.stringify(list)); } catch (e) {}
    if (typeof window.LeshozDB !== 'undefined' && LeshozDB.isEnabled() && saveFn) {
        return saveFn(list).then(function() { return list; });
    }
    return Promise.resolve(list);
}

function persistRegistryToDb(list, saveFn, storageKey, seedArray, fetchFn, onDone) {
    return saveRegistryAsync(storageKey, list, saveFn).then(function() {
        if (typeof window.LeshozDB !== 'undefined' && LeshozDB.isEnabled()) {
            return refreshRegistryList(storageKey, seedArray, fetchFn);
        }
        return list;
    }).then(function(fresh) {
        if (typeof onDone === 'function') onDone(fresh);
        return fresh;
    }).catch(function(err) {
        var hint = 'Ошибка сохранения в базу данных';
        if (err && (err.code === '42501' || (err.message && err.message.indexOf('row-level security') >= 0))) {
            hint = 'Нет прав на запись. В Supabase SQL Editor выполните файл 003_fix_anon_access.sql';
        } else if (err && (err.code === '23505' || (err.message && err.message.indexOf('duplicate key') >= 0))) {
            hint = 'Такая запись уже есть (например, email занят). Укажите другой email.';
        } else if (err && err.message) {
            hint += ': ' + err.message;
        }
        if (typeof showNotification === 'function') {
            showNotification(hint, 'error');
        }
        if (typeof DEBUG !== 'undefined' && DEBUG) console.warn('DB save:', err);
        throw err;
    });
}

function loadEmployeesRegistry() {
    return _loadRegistryLocal('leshoz_employees_registry', EMPLOYEES_REGISTRY_SEED);
}

function saveEmployeesRegistry(list) {
    saveRegistryAsync('leshoz_employees_registry', list, function(data) {
        return LeshozDB.saveEmployees(data);
    });
}

function initRegistryEmployees() {
    var grid = document.getElementById('employeesRegistryGrid');
    var carouselViewport = document.getElementById('employeesCarouselViewport');
    var carouselWrapper = document.getElementById('employeesCarouselWrapper');
    var carouselPrev = document.getElementById('employeesCarouselPrev');
    var carouselNext = document.getElementById('employeesCarouselNext');
    var carouselIndicators = document.getElementById('employeesCarouselIndicators');
    if (!grid) return;

    loadRegistryAsync('leshoz_employees_registry', EMPLOYEES_REGISTRY_SEED, function() {
        return LeshozDB.fetchEmployees();
    }, function(employees) {
    var searchInput = document.getElementById('employeesSearch');
    var filterWrap = document.getElementById('employeesFilters');
    var emptyEl = document.getElementById('employeesEmpty');
    var countLabel = document.getElementById('employeesCountLabel');
    var detailModal = document.getElementById('employeeDetailModal');
    var addModal = document.getElementById('employeeAddModal');
    var addForm = document.getElementById('employeeAddForm');
    var activeDept = 'all';
    var originCard = null;

    bindMacModal(detailModal, ['#employeeDetailClose', '#employeeDetailCloseBtn']);
    bindMacModal(addModal, ['#employeeAddClose', '#employeeAddCancel']);

    document.getElementById('employeesAddBtn').addEventListener('click', function() {
        macModalState.origin = null;
        openMacModal(addModal, null);
    });

    if (addForm) {
        addForm.addEventListener('submit', function(e) {
            e.preventDefault();
            if (!addForm.checkValidity()) {
                addForm.reportValidity();
                return;
            }
            var dept = document.getElementById('addDepartment').value;
            var first = document.getElementById('addFirstName').value.trim();
            var last = document.getElementById('addLastName').value.trim();
            var email = document.getElementById('addEmail').value.trim().toLowerCase();
            if (employees.some(function(emp) { return (emp.email || '').toLowerCase() === email; })) {
                if (typeof showNotification === 'function') {
                    showNotification('Сотрудник с таким email уже есть в реестре', 'error');
                }
                return;
            }
            var saveBtn = addForm.querySelector('button[type="submit"]');
            if (saveBtn) saveBtn.disabled = true;
            var newEmp = {
                id: String(Date.now()).slice(-6),
                firstName: first,
                lastName: last,
                middleName: document.getElementById('addMiddleName').value.trim(),
                position: document.getElementById('addPosition').value.trim(),
                department: dept,
                email: email,
                phone: document.getElementById('addPhone').value.trim(),
                status: 'В офисе',
                statusClass: 'badge-primary',
                hireDate: new Date().toLocaleDateString('ru-RU'),
                site: 'Офис',
                bio: 'Новый сотрудник, данные внесены в реестр.',
                photoUrl: document.getElementById('addPhotoUrl').value.trim() || ''
            };
            persistRegistryToDb(
                employees.concat([newEmp]),
                function() { return LeshozDB.saveEmployee(newEmp); },
                'leshoz_employees_registry',
                EMPLOYEES_REGISTRY_SEED,
                function() { return LeshozDB.fetchEmployees(); },
                function(fresh) {
                    employees = fresh;
                    closeMacModal(addModal);
                    addForm.reset();
                    render();
                    if (typeof showNotification === 'function') {
                        showNotification('Сотрудник «' + employeeFullName(newEmp) + '» добавлен в базу', 'success');
                    }
                }
            ).catch(function() {}).finally(function() {
                if (saveBtn) saveBtn.disabled = false;
            });
        });
    }

    if (filterWrap) {
        filterWrap.querySelectorAll('[data-department]').forEach(function(btn) {
            btn.addEventListener('click', function() {
                filterWrap.querySelectorAll('[data-department]').forEach(function(b) { b.classList.remove('active-filter'); });
                this.classList.add('active-filter');
                activeDept = this.getAttribute('data-department') || 'all';
                render();
            });
        });
    }

    if (searchInput) {
        searchInput.addEventListener('input', render);
    }

    document.querySelectorAll('.registry-stat-card').forEach(function(card) {
        card.style.cursor = 'pointer';
        card.addEventListener('click', function() {
            var stat = card.getAttribute('data-stat');
            if (!filterWrap) return;
            filterWrap.querySelectorAll('[data-department]').forEach(function(b) { b.classList.remove('active-filter'); });
            var targetDept = stat === 'total' ? 'all' : stat;
            var btn = filterWrap.querySelector('[data-department="' + targetDept + '"]');
            if (btn) {
                btn.classList.add('active-filter');
                activeDept = targetDept;
                render();
            }
        });
    });

    function getFiltered() {
        var q = searchInput ? searchInput.value.trim().toLowerCase() : '';
        return employees.filter(function(emp) {
            var deptOk = activeDept === 'all' || emp.department === activeDept;
            var text = (employeeFullName(emp) + ' ' + (EMPLOYEE_DEPT_LABELS[emp.department] || '') + ' ' + emp.email + ' ' + emp.position).toLowerCase();
            var searchOk = !q || text.indexOf(q) >= 0;
            return deptOk && searchOk;
        });
    }

    function updateStats() {
        var total = employees.length;
        var forestry = employees.filter(function(e) { return e.department === 'forestry'; }).length;
        var ecology = employees.filter(function(e) { return e.department === 'ecology'; }).length;
        var admin = employees.filter(function(e) { return e.department === 'administration'; }).length;
        var elTotal = document.getElementById('statTotal');
        var elFor = document.getElementById('statForestry');
        var elEco = document.getElementById('statEcology');
        var elAdm = document.getElementById('statAdministration');
        if (elTotal) elTotal.textContent = total;
        if (elFor) elFor.textContent = forestry;
        if (elEco) elEco.textContent = ecology;
        if (elAdm) elAdm.textContent = admin;
    }

    function openEmployeeDetail(emp, cardEl) {
        originCard = cardEl;
        document.getElementById('employeeDetailTitle').textContent = employeeFullName(emp);
        document.getElementById('employeeDetailPosition').textContent = emp.position;
        document.getElementById('employeeDetailDepartment').textContent = EMPLOYEE_DEPT_LABELS[emp.department] || emp.department;
        document.getElementById('employeeDetailNumber').textContent = emp.id;
        document.getElementById('employeeDetailEmail').textContent = emp.email;
        document.getElementById('employeeDetailPhone').textContent = emp.phone;
        document.getElementById('employeeDetailHire').textContent = emp.hireDate || '—';
        document.getElementById('employeeDetailSite').textContent = emp.site || '—';
        document.getElementById('employeeDetailBio').textContent = emp.bio || '';
        var statusEl = document.getElementById('employeeDetailStatus');
        statusEl.textContent = emp.status;
        statusEl.className = 'badge mt-sm ' + (emp.statusClass || 'badge-primary');
        var photo = document.getElementById('employeeDetailPhoto');
        photo.src = employeePhotoUrl(emp);
        photo.alt = employeeFullName(emp);
        openMacModal(detailModal, cardEl);
    }

    function render() {
        var list = getFiltered();
        updateStats();
        grid.innerHTML = '';

        if (emptyEl) emptyEl.style.display = list.length ? 'none' : 'block';
        if (countLabel) {
            countLabel.textContent = list.length
                ? 'Показано ' + list.length + ' из ' + employees.length + ' сотрудников'
                : '';
        }

        list.forEach(function(emp) {
            var card = document.createElement('article');
            card.className = 'card registry-employee-card card-hover';
            card.setAttribute('tabindex', '0');
            card.setAttribute('role', 'button');
            card.setAttribute('aria-label', employeeFullName(emp) + ' — открыть карточку');

            card.innerHTML =
                '<div class="registry-employee-photo-wrap">' +
                    '<img class="registry-employee-photo" src="' + employeePhotoUrl(emp) + '" alt="' + employeeFullName(emp) + '" loading="lazy" width="96" height="96">' +
                    '<span class="registry-employee-status badge ' + (emp.statusClass || 'badge-primary') + '">' + emp.status + '</span>' +
                '</div>' +
                '<h4 class="mb-xs">' + employeeFullName(emp) + '</h4>' +
                '<p class="text-caption mb-sm">' + emp.position + '</p>' +
                '<p class="text-secondary text-small mb-md">' + (EMPLOYEE_DEPT_LABELS[emp.department] || '') + '</p>' +
                '<div class="flex flex-column gap-xs mb-md">' +
                    '<span class="text-small">📧 ' + emp.email + '</span>' +
                    '<span class="text-small">📱 ' + emp.phone + '</span>' +
                '</div>' +
                '<span class="registry-employee-hint">Открыть карточку →</span>';

            function openFromCard() { openEmployeeDetail(emp, card); }
            card.addEventListener('click', openFromCard);
            card.addEventListener('keydown', function(e) {
                if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault();
                    openFromCard();
                }
            });

            grid.appendChild(card);
        });

        if (carouselWrapper) {
            carouselWrapper.style.display = list.length ? '' : 'none';
        }
        refreshRegistryCardsCarousel({
            viewport: carouselViewport,
            track: grid,
            prevBtn: carouselPrev,
            nextBtn: carouselNext,
            indicators: carouselIndicators,
            wrapper: carouselWrapper
        });
    }

    document.addEventListener('keydown', function(e) {
        if (e.key !== 'Escape') return;
        if (detailModal && detailModal.classList.contains('is-open')) closeMacModal(detailModal);
        else if (addModal && addModal.classList.contains('is-open')) closeMacModal(addModal);
    });

    render();
    });
}

// ===== Реестр оборудования (карточки с фото) =====
var EQUIPMENT_CATEGORY_LABELS = {
    hand: 'Ручной инструмент',
    mechanization: 'Механизация',
    transport: 'Транспорт',
    ppe: 'СИЗ'
};

var EQUIPMENT_CATEGORY_ICONS = {
    hand: '🔧',
    mechanization: '🚜',
    transport: '🚗',
    ppe: '⛑️'
};

var EQUIPMENT_STATUS_META = {
    working: { label: 'В работе', badge: 'badge-success' },
    repair: { label: 'На ремонте', badge: 'badge-warning' },
    warehouse: { label: 'На складе', badge: 'badge-primary' },
    written_off: { label: 'Списано', badge: 'badge-warning' },
    maintenance: { label: 'ТО', badge: 'badge-warning' }
};

var EQUIPMENT_REGISTRY_SEED = [
    { id: 'EQ-1042', name: 'Бензопила STIHL MS 261', category: 'hand', model: 'MS 261 C-M', location: 'Склад №2, стеллаж А', responsible: 'Козлов А.Н.', status: 'working', statusLabel: 'В работе', acquired: '14.03.2021', maintenance: '15.08.2026', description: 'Профессиональная бензопила для валки и обрезки. Комплект СИЗ обязателен.' },
    { id: 'EQ-0087', name: 'Трактор лесной', category: 'mechanization', model: 'John Deere 6155M', location: 'Участок «Северный»', responsible: 'Иванов П.С.', status: 'working', statusLabel: 'В работе', acquired: '02.11.2018', maintenance: '01.07.2026', description: 'Универсальный трактор для лесных и погрузочных работ.' },
    { id: 'EQ-1156', name: 'Электропила Makita', category: 'hand', model: 'UC4041A', location: 'Мастерская', responsible: 'Морозов Д.В.', status: 'repair', statusLabel: 'На ремонте', acquired: '20.05.2022', maintenance: '—', description: 'На диагностике: замена цепи и проверка двигателя.' },
    { id: 'EQ-0023', name: 'Пикап служебный', category: 'transport', model: 'Toyota Hilux', location: 'Гараж, парковка 1', responsible: 'Семенов И.А.', status: 'working', statusLabel: 'В работе', acquired: '09.01.2019', maintenance: '20.06.2026', description: 'Служебный транспорт для выездов на участки.' },
    { id: 'EQ-2101', name: 'Каска защитная (комплект 50 шт.)', category: 'ppe', model: 'Защита-Лес', location: 'Склад СИЗ', responsible: 'Петров С.М.', status: 'warehouse', statusLabel: 'На складе', acquired: '11.04.2020', maintenance: '—', description: 'Комплект касок для бригад, выдача по журналу.' },
    { id: 'EQ-1890', name: 'Влагомер древесины', category: 'hand', model: 'Protimeter BLD5365', location: 'Лаборатория экологии', responsible: 'Орлова Е.П.', status: 'working', statusLabel: 'В работе', acquired: '30.09.2023', maintenance: '10.12.2026', description: 'Измерение влажности древесины при инвентаризации.' },
    { id: 'EQ-0045', name: 'Посадочная машина', category: 'mechanization', model: 'Silvicultor S-25', location: 'Участок «Восточный»', responsible: 'Семенов И.А.', status: 'maintenance', statusLabel: 'ТО до 28.05', acquired: '18.06.2017', maintenance: '28.05.2026', description: 'Машина для механизированной посадки саженцев.' },
    { id: 'EQ-0334', name: 'Генератор бензиновый', category: 'mechanization', model: 'Honda EU22i', location: 'Склад №1', responsible: '—', status: 'repair', statusLabel: 'На ремонте', acquired: '05.02.2020', maintenance: '—', description: 'Ожидает запчасти для ремонта карбюратора.' },
    { id: 'EQ-1200', name: 'Мотокоса Husqvarna', category: 'hand', model: '535RX', location: 'Склад №2', responsible: 'Козлов А.Н.', status: 'working', statusLabel: 'В работе', acquired: '12.08.2024', maintenance: '05.09.2026', description: 'Косьба травы и молодняка на просеках.' },
    { id: 'EQ-0055', name: 'Прицеп лесной', category: 'transport', model: 'ТСТ-4.5', location: 'Гараж', responsible: 'Иванов П.С.', status: 'working', statusLabel: 'В работе', acquired: '22.03.2016', maintenance: '14.07.2026', description: 'Перевозка инструмента и саженцев.' }
];

function equipmentPhotoUrl(item) {
    if (item.photoUrl) return item.photoUrl;
    return 'https://picsum.photos/seed/' + encodeURIComponent(item.id) + '/256/256';
}

function equipmentStatusMeta(item) {
    if (item.statusLabel && item.status === 'maintenance') {
        return { label: item.statusLabel, badge: 'badge-warning' };
    }
    return EQUIPMENT_STATUS_META[item.status] || { label: item.statusLabel || '—', badge: 'badge-primary' };
}

function loadEquipmentRegistry() {
    return _loadRegistryLocal('leshoz_equipment_registry', EQUIPMENT_REGISTRY_SEED);
}

function saveEquipmentRegistry(list) {
    saveRegistryAsync('leshoz_equipment_registry', list, function(data) {
        return LeshozDB.saveEquipment(data);
    });
}

function refreshRegistryCardsCarousel(cfg) {
    var viewport = cfg.viewport;
    var track = cfg.track;
    var prevBtn = cfg.prevBtn;
    var nextBtn = cfg.nextBtn;
    var indicatorsEl = cfg.indicators;
    var wrapper = cfg.wrapper;
    if (!viewport || !track) return;

    var cards = track.querySelectorAll('.registry-employee-card, .registry-equipment-card, .registry-plot-card');

    function scrollStep() {
        if (!cards.length) return viewport.clientWidth * 0.85;
        var gap = parseFloat(getComputedStyle(track).gap) || 24;
        return cards[0].offsetWidth + gap;
    }

    function updateControls() {
        var maxScroll = viewport.scrollWidth - viewport.clientWidth;
        var hasOverflow = maxScroll > 8;
        if (prevBtn) prevBtn.disabled = !hasOverflow || viewport.scrollLeft <= 4;
        if (nextBtn) nextBtn.disabled = !hasOverflow || viewport.scrollLeft >= maxScroll - 4;
        if (wrapper) wrapper.classList.toggle('registry-carousel--static', !hasOverflow);
    }

    function activeIndex() {
        if (!cards.length) return 0;
        var step = scrollStep();
        return Math.min(cards.length - 1, Math.round(viewport.scrollLeft / step));
    }

    function buildIndicators() {
        if (!indicatorsEl) return;
        indicatorsEl.innerHTML = '';
        if (cards.length <= 1) {
            indicatorsEl.setAttribute('aria-hidden', 'true');
            return;
        }
        indicatorsEl.setAttribute('aria-hidden', 'false');
        cards.forEach(function(card, index) {
            var dot = document.createElement('button');
            dot.type = 'button';
            dot.className = 'registry-carousel-indicator' + (index === activeIndex() ? ' active' : '');
            dot.setAttribute('aria-label', 'Карточка ' + (index + 1));
            dot.addEventListener('click', function() {
                viewport.scrollTo({ left: index * scrollStep(), behavior: 'smooth' });
            });
            indicatorsEl.appendChild(dot);
        });
    }

    function syncIndicators() {
        if (!indicatorsEl) return;
        var idx = activeIndex();
        var dots = indicatorsEl.querySelectorAll('.registry-carousel-indicator');
        dots.forEach(function(dot, i) {
            dot.classList.toggle('active', i === idx);
        });
    }

    if (prevBtn) {
        prevBtn.onclick = function() {
            viewport.scrollBy({ left: -scrollStep(), behavior: 'smooth' });
        };
    }
    if (nextBtn) {
        nextBtn.onclick = function() {
            viewport.scrollBy({ left: scrollStep(), behavior: 'smooth' });
        };
    }

    if (!viewport.dataset.carouselBound) {
        viewport.dataset.carouselBound = '1';
        viewport.addEventListener('scroll', function() {
            updateControls();
            syncIndicators();
        }, { passive: true });
        var touchStartX = 0;
        viewport.addEventListener('touchstart', function(e) {
            touchStartX = e.changedTouches[0].screenX;
        }, { passive: true });
        viewport.addEventListener('touchend', function(e) {
            var diff = touchStartX - e.changedTouches[0].screenX;
            if (Math.abs(diff) > 40) {
                viewport.scrollBy({ left: diff > 0 ? scrollStep() : -scrollStep(), behavior: 'smooth' });
            }
        }, { passive: true });
        window.addEventListener('resize', function() {
            updateControls();
            buildIndicators();
        });
    }

    viewport.scrollLeft = 0;
    buildIndicators();
    updateControls();
    syncIndicators();
}

function initRegistryEquipment() {
    var grid = document.getElementById('equipmentRegistryGrid');
    var carouselViewport = document.getElementById('equipmentCarouselViewport');
    var carouselWrapper = document.getElementById('equipmentCarouselWrapper');
    var carouselPrev = document.getElementById('equipmentCarouselPrev');
    var carouselNext = document.getElementById('equipmentCarouselNext');
    var carouselIndicators = document.getElementById('equipmentCarouselIndicators');
    if (!grid) return;

    loadRegistryAsync('leshoz_equipment_registry', EQUIPMENT_REGISTRY_SEED, function() {
        return LeshozDB.fetchEquipment();
    }, function(items) {
    var searchInput = document.getElementById('equipmentSearch');
    var filterWrap = document.getElementById('equipmentFilters');
    var emptyEl = document.getElementById('equipmentEmpty');
    var countLabel = document.getElementById('equipmentCountLabel');
    var detailModal = document.getElementById('equipmentDetailModal');
    var addModal = document.getElementById('equipmentAddModal');
    var addForm = document.getElementById('equipmentAddForm');
    var activeCategory = 'all';
    var activeStatus = 'all';

    bindMacModal(detailModal, ['#equipmentDetailClose', '#equipmentDetailCloseBtn']);
    bindMacModal(addModal, ['#equipmentAddClose', '#equipmentAddCancel']);

    document.getElementById('equipmentAddBtn').addEventListener('click', function() {
        macModalState.origin = null;
        openMacModal(addModal, null);
    });

    if (addForm) {
        addForm.addEventListener('submit', function(e) {
            e.preventDefault();
            var status = document.getElementById('addEqStatus').value;
            var meta = EQUIPMENT_STATUS_META[status] || EQUIPMENT_STATUS_META.working;
            var newItem = {
                id: document.getElementById('addEqInventory').value.trim(),
                name: document.getElementById('addEqName').value.trim(),
                category: document.getElementById('addEqCategory').value,
                model: document.getElementById('addEqModel').value.trim() || '—',
                location: document.getElementById('addEqLocation').value.trim(),
                responsible: document.getElementById('addEqResponsible').value.trim() || '—',
                status: status,
                statusLabel: meta.label,
                acquired: new Date().toLocaleDateString('ru-RU'),
                maintenance: '—',
                description: 'Новая единица учёта, добавлена в реестр.',
                photoUrl: document.getElementById('addEqPhotoUrl').value.trim() || ''
            };
            persistRegistryToDb(
                items.concat([newItem]),
                function() { return LeshozDB.saveEquipment([newItem]); },
                'leshoz_equipment_registry',
                EQUIPMENT_REGISTRY_SEED,
                function() { return LeshozDB.fetchEquipment(); },
                function(fresh) {
                    items = fresh;
                    closeMacModal(addModal);
                    addForm.reset();
                    render();
                    if (typeof showNotification === 'function') {
                        showNotification('«' + newItem.name + '» добавлено в базу', 'success');
                    }
                }
            );
        });
    }

    if (filterWrap) {
        filterWrap.querySelectorAll('[data-category]').forEach(function(btn) {
            btn.addEventListener('click', function() {
                filterWrap.querySelectorAll('[data-category]').forEach(function(b) { b.classList.remove('active-filter'); });
                this.classList.add('active-filter');
                activeCategory = this.getAttribute('data-category') || 'all';
                activeStatus = 'all';
                render();
            });
        });
    }

    if (searchInput) searchInput.addEventListener('input', render);

    document.querySelectorAll('#equipmentStats .registry-stat-card').forEach(function(card) {
        card.style.cursor = 'pointer';
        card.addEventListener('click', function() {
            var stat = card.getAttribute('data-stat');
            activeStatus = stat === 'total' ? 'all' : stat;
            if (filterWrap && stat !== 'total') {
                filterWrap.querySelectorAll('[data-category]').forEach(function(b) { b.classList.remove('active-filter'); });
                var allBtn = filterWrap.querySelector('[data-category="all"]');
                if (allBtn) allBtn.classList.add('active-filter');
                activeCategory = 'all';
            }
            render();
        });
    });

    document.getElementById('equipmentDetailReportBtn').addEventListener('click', function() {
        closeMacModal(detailModal);
        if (typeof showNotification === 'function') {
            showNotification('Заявка на ремонт отправлена в техотдел', 'success');
        }
    });

    function matchesStatus(item) {
        if (activeStatus === 'all') return true;
        if (activeStatus === 'working') return item.status === 'working' || item.status === 'warehouse' || item.status === 'maintenance';
        if (activeStatus === 'repair') return item.status === 'repair';
        if (activeStatus === 'written_off') return item.status === 'written_off';
        return true;
    }

    function getFiltered() {
        var q = searchInput ? searchInput.value.trim().toLowerCase() : '';
        return items.filter(function(item) {
            var catOk = activeCategory === 'all' || item.category === activeCategory;
            var statOk = matchesStatus(item);
            var text = (item.name + ' ' + item.id + ' ' + (EQUIPMENT_CATEGORY_LABELS[item.category] || '') + ' ' + item.model + ' ' + item.location).toLowerCase();
            return catOk && statOk && (!q || text.indexOf(q) >= 0);
        });
    }

    function updateStats() {
        var working = items.filter(function(i) { return i.status === 'working' || i.status === 'warehouse' || i.status === 'maintenance'; }).length;
        var repair = items.filter(function(i) { return i.status === 'repair'; }).length;
        var written = items.filter(function(i) { return i.status === 'written_off'; }).length;
        var elT = document.getElementById('eqStatTotal');
        var elW = document.getElementById('eqStatWorking');
        var elR = document.getElementById('eqStatRepair');
        var elS = document.getElementById('eqStatWrittenOff');
        if (elT) elT.textContent = items.length;
        if (elW) elW.textContent = working;
        if (elR) elR.textContent = repair;
        if (elS) elS.textContent = written;
    }

    function openEquipmentDetail(item, cardEl) {
        var meta = equipmentStatusMeta(item);
        document.getElementById('equipmentDetailTitle').textContent = item.name;
        document.getElementById('equipmentDetailInventory').textContent = 'Инв. № ' + item.id;
        document.getElementById('equipmentDetailCategory').textContent = EQUIPMENT_CATEGORY_LABELS[item.category] || item.category;
        document.getElementById('equipmentDetailModel').textContent = item.model || '—';
        document.getElementById('equipmentDetailLocation').textContent = item.location || '—';
        document.getElementById('equipmentDetailResponsible').textContent = item.responsible || '—';
        document.getElementById('equipmentDetailAcquired').textContent = item.acquired || '—';
        document.getElementById('equipmentDetailMaintenance').textContent = item.maintenance || '—';
        document.getElementById('equipmentDetailDescription').textContent = item.description || '';
        var statusEl = document.getElementById('equipmentDetailStatus');
        statusEl.textContent = meta.label;
        statusEl.className = 'badge mt-sm ' + meta.badge;
        var photo = document.getElementById('equipmentDetailPhoto');
        photo.src = equipmentPhotoUrl(item);
        photo.alt = item.name;
        openMacModal(detailModal, cardEl);
    }

    function render() {
        var list = getFiltered();
        updateStats();
        grid.innerHTML = '';
        if (emptyEl) emptyEl.style.display = list.length ? 'none' : 'block';
        if (countLabel) {
            countLabel.textContent = list.length ? 'Показано ' + list.length + ' из ' + items.length + ' единиц' : '';
        }

        list.forEach(function(item) {
            var meta = equipmentStatusMeta(item);
            var icon = EQUIPMENT_CATEGORY_ICONS[item.category] || '📦';
            var card = document.createElement('article');
            card.className = 'card registry-employee-card registry-equipment-card card-hover';
            card.setAttribute('tabindex', '0');
            card.setAttribute('role', 'button');

            card.innerHTML =
                '<div class="registry-employee-photo-wrap">' +
                    '<img class="registry-employee-photo" src="' + equipmentPhotoUrl(item) + '" alt="' + item.name + '" loading="lazy" width="96" height="96" onerror="this.style.display=\'none\';this.nextElementSibling.style.display=\'flex\'">' +
                    '<span class="registry-equipment-photo-fallback" style="display:none">' + icon + '</span>' +
                    '<span class="registry-employee-status badge ' + meta.badge + '">' + meta.label + '</span>' +
                '</div>' +
                '<p class="text-caption mb-xs">' + item.id + '</p>' +
                '<h4 class="mb-xs">' + item.name + '</h4>' +
                '<p class="text-caption mb-sm">' + (item.model || '—') + '</p>' +
                '<p class="text-secondary text-small mb-md">' + (EQUIPMENT_CATEGORY_LABELS[item.category] || '') + '</p>' +
                '<div class="flex flex-column gap-xs mb-md">' +
                    '<span class="text-small">📍 ' + item.location + '</span>' +
                    '<span class="text-small">👤 ' + (item.responsible || '—') + '</span>' +
                '</div>' +
                '<span class="registry-employee-hint">Открыть карточку →</span>';

            function openCard() { openEquipmentDetail(item, card); }
            card.addEventListener('click', openCard);
            card.addEventListener('keydown', function(e) {
                if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); openCard(); }
            });
            grid.appendChild(card);
        });

        if (carouselWrapper) {
            carouselWrapper.style.display = list.length ? '' : 'none';
        }
        refreshRegistryCardsCarousel({
            viewport: carouselViewport,
            track: grid,
            prevBtn: carouselPrev,
            nextBtn: carouselNext,
            indicators: carouselIndicators,
            wrapper: carouselWrapper
        });
    }

    document.addEventListener('keydown', function(e) {
        if (e.key !== 'Escape') return;
        if (detailModal && detailModal.classList.contains('is-open')) closeMacModal(detailModal);
        else if (addModal && addModal.classList.contains('is-open')) closeMacModal(addModal);
    });

    render();
    });
}

// ===== Реестр участков (карточки с фото) =====
var PLOT_FOREST_LABELS = {
    coniferous: 'Хвойный',
    deciduous: 'Лиственный',
    mixed: 'Смешанный'
};

var PLOT_STATE_META = {
    normal: { label: 'Норма', badge: 'badge-success' },
    care: { label: 'Требует ухода', badge: 'badge-warning' },
    restoration: { label: 'Восстановление', badge: 'badge-warning' },
    reserve: { label: 'Заповедная зона', badge: 'badge-primary' }
};

var PLOTS_REGISTRY_SEED = [
    { id: 'PL-01', name: 'Северный', cadastre: '77:12:0012345', area: 312, forestType: 'coniferous', district: 'Клинский район', responsible: 'Иванов П.С.', state: 'normal', lastInspection: '15.05.2026', density: '0.82', coords: '56.35° N, 36.72° E', description: 'Крупный хвойный массив с плановыми рубками ухода. Осмотр проводится ежемесячно.', restorationPct: 0, saplings: 0 },
    { id: 'PL-02', name: 'Восточный', cadastre: '77:12:0012890', area: 245, forestType: 'mixed', district: 'Дмитровский район', responsible: 'Семенов И.А.', state: 'restoration', lastInspection: '02.05.2026', density: '0.65', coords: '56.41° N, 37.15° E', description: 'Активный проект посадки: 12 400 саженцев сосны и берёзы.', restorationPct: 62, saplings: 12400 },
    { id: 'PL-03', name: 'Западная роща', cadastre: '77:12:0013012', area: 178, forestType: 'deciduous', district: 'Солнечногорск', responsible: 'Козлов А.Н.', state: 'normal', lastInspection: '20.04.2026', density: '0.78', coords: '56.12° N, 36.55° E', description: 'Лиственный участок с дубово-берёзовым составом.', restorationPct: 0, saplings: 0 },
    { id: 'PL-04', name: 'Южная долина', cadastre: '77:12:0013155', area: 156, forestType: 'mixed', district: 'Истринский район', responsible: 'Орлова Е.П.', state: 'care', lastInspection: '10.03.2026', density: '0.71', coords: '55.92° N, 36.88° E', description: 'Требуется прореживание и санитарные рубки на южном склоне.', restorationPct: 0, saplings: 0 },
    { id: 'PL-05', name: 'Береговой', cadastre: '77:12:0013201', area: 89, forestType: 'deciduous', district: 'Звенигород', responsible: 'Сидорова М.А.', state: 'reserve', lastInspection: '28.04.2026', density: '0.88', coords: '55.73° N, 36.85° E', description: 'Заповедная зона у водоёма. Любые работы только по спецразрешению.', restorationPct: 0, saplings: 0 },
    { id: 'PL-06', name: 'Центральный', cadastre: '77:12:0013400', area: 420, forestType: 'coniferous', district: 'Клинский район', responsible: 'Иванов П.С.', state: 'normal', lastInspection: '18.05.2026', density: '0.85', coords: '56.28° N, 36.68° E', description: 'Центральный хвойный массив, основной резерв древесины участка.', restorationPct: 0, saplings: 0 },
    { id: 'PL-07', name: 'Речной бор', cadastre: '77:12:0013522', area: 134, forestType: 'deciduous', district: 'Истринский район', responsible: 'Орлова Е.П.', state: 'normal', lastInspection: '05.05.2026', density: '0.76', coords: '55.98° N, 36.95° E', description: 'Прибрежная дубрава, мониторинг эрозии берегов.', restorationPct: 0, saplings: 0 },
    { id: 'PL-08', name: 'Новый массив', cadastre: '77:12:0013601', area: 198, forestType: 'coniferous', district: 'Дмитровский район', responsible: 'Семенов И.А.', state: 'restoration', lastInspection: '01.05.2026', density: '0.58', coords: '56.45° N, 37.22° E', description: 'Молодняк после пожара 2023 г., активное восстановление.', restorationPct: 38, saplings: 8200 },
    { id: 'PL-09', name: 'Пролеска', cadastre: '77:12:0013710', area: 67, forestType: 'mixed', district: 'Солнечногорск', responsible: 'Козлов А.Н.', state: 'care', lastInspection: '22.02.2026', density: '0.69', coords: '56.08° N, 36.48° E', description: 'Смешанный лес, требуется обновление паспорта лесоучастка.', restorationPct: 0, saplings: 0 },
    { id: 'PL-10', name: 'Сосновый хребет', cadastre: '77:12:0013888', area: 520, forestType: 'coniferous', district: 'Клинский район', responsible: 'Иванов П.С.', state: 'normal', lastInspection: '12.05.2026', density: '0.91', coords: '56.52° N, 36.81° E', description: 'Самый крупный хвойный участок компании, зона отдыха запрещена.', restorationPct: 0, saplings: 0 }
];

function plotPhotoUrl(plot) {
    if (plot.photoUrl) return plot.photoUrl;
    return 'https://picsum.photos/seed/' + encodeURIComponent(plot.id) + '/480/280';
}

function plotDisplayName(plot) {
    return 'Участок «' + plot.name + '»';
}

function formatAreaHa(n) {
    return String(n).replace(/\B(?=(\d{3})+(?!\d))/g, ' ');
}

function loadPlotsRegistry() {
    return _loadRegistryLocal('leshoz_plots_registry', PLOTS_REGISTRY_SEED);
}

function savePlotsRegistry(list) {
    saveRegistryAsync('leshoz_plots_registry', list, function(data) {
        return LeshozDB.savePlots(data);
    });
}

function plotStateMeta(plot) {
    return PLOT_STATE_META[plot.state] || { label: '—', badge: 'badge-primary' };
}

function initRegistryPlots() {
    var grid = document.getElementById('plotsRegistryGrid');
    var carouselViewport = document.getElementById('plotsCarouselViewport');
    var carouselWrapper = document.getElementById('plotsCarouselWrapper');
    var carouselPrev = document.getElementById('plotsCarouselPrev');
    var carouselNext = document.getElementById('plotsCarouselNext');
    var carouselIndicators = document.getElementById('plotsCarouselIndicators');
    if (!grid) return;

    loadRegistryAsync('leshoz_plots_registry', PLOTS_REGISTRY_SEED, function() {
        return LeshozDB.fetchPlots();
    }, function(plots) {
    var searchInput = document.getElementById('plotsSearch');
    var stateFilters = document.getElementById('plotsStateFilters');
    var emptyEl = document.getElementById('plotsEmpty');
    var countLabel = document.getElementById('plotsCountLabel');
    var detailModal = document.getElementById('plotDetailModal');
    var addModal = document.getElementById('plotAddModal');
    var addForm = document.getElementById('plotAddForm');
    var activeState = 'all';
    var activeForest = 'all';

    bindMacModal(detailModal, ['#plotDetailClose', '#plotDetailCloseBtn']);
    bindMacModal(addModal, ['#plotAddClose', '#plotAddCancel']);

    document.getElementById('plotsAddBtn').addEventListener('click', function() {
        macModalState.origin = null;
        openMacModal(addModal, null);
    });

    if (addForm) {
        addForm.addEventListener('submit', function(e) {
            e.preventDefault();
            var state = document.getElementById('addPlotState').value;
            var forest = document.getElementById('addPlotForest').value;
            var newPlot = {
                id: 'PL-' + String(Date.now()).slice(-4),
                name: document.getElementById('addPlotName').value.trim(),
                cadastre: document.getElementById('addPlotCadastre').value.trim(),
                area: parseInt(document.getElementById('addPlotArea').value, 10) || 0,
                forestType: forest,
                district: document.getElementById('addPlotDistrict').value.trim(),
                responsible: document.getElementById('addPlotResponsible').value.trim() || '—',
                state: state,
                lastInspection: new Date().toLocaleDateString('ru-RU'),
                density: '—',
                coords: '—',
                description: 'Новый лесной участок, добавлен в реестр.',
                restorationPct: state === 'restoration' ? 5 : 0,
                saplings: 0,
                photoUrl: document.getElementById('addPlotPhotoUrl').value.trim() || ''
            };
            persistRegistryToDb(
                plots.concat([newPlot]),
                function() { return LeshozDB.savePlots([newPlot]); },
                'leshoz_plots_registry',
                PLOTS_REGISTRY_SEED,
                function() { return LeshozDB.fetchPlots(); },
                function(fresh) {
                    plots = fresh;
                    closeMacModal(addModal);
                    addForm.reset();
                    render();
                    if (typeof showNotification === 'function') {
                        showNotification('Участок «' + newPlot.name + '» добавлен в базу', 'success');
                    }
                }
            );
        });
    }

    if (stateFilters) {
        stateFilters.querySelectorAll('[data-state]').forEach(function(btn) {
            btn.addEventListener('click', function() {
                stateFilters.querySelectorAll('[data-state]').forEach(function(b) { b.classList.remove('active-filter'); });
                this.classList.add('active-filter');
                activeState = this.getAttribute('data-state') || 'all';
                activeForest = 'all';
                render();
            });
        });
    }

    if (searchInput) searchInput.addEventListener('input', render);

    document.querySelectorAll('#plotsStats .registry-stat-card').forEach(function(card) {
        card.style.cursor = 'pointer';
        card.addEventListener('click', function() {
            var stat = card.getAttribute('data-stat');
            activeForest = 'all';
            activeState = 'all';
            if (stat === 'coniferous' || stat === 'deciduous') {
                activeForest = stat;
                if (stateFilters) {
                    stateFilters.querySelectorAll('[data-state]').forEach(function(b) { b.classList.remove('active-filter'); });
                    var allBtn = stateFilters.querySelector('[data-state="all"]');
                    if (allBtn) allBtn.classList.add('active-filter');
                }
            }
            render();
        });
    });

    document.getElementById('plotDetailInspectBtn').addEventListener('click', function() {
        closeMacModal(detailModal);
        if (typeof showNotification === 'function') showNotification('Осмотр запланирован на следующую неделю', 'success');
    });
    document.getElementById('plotDetailMapBtn').addEventListener('click', function() {
        if (typeof showNotification === 'function') showNotification('Карта участка открыта (демо)', 'info');
    });

    function getFiltered() {
        var q = searchInput ? searchInput.value.trim().toLowerCase() : '';
        return plots.filter(function(p) {
            var stateOk = activeState === 'all' || p.state === activeState;
            var forestOk = activeForest === 'all' || p.forestType === activeForest;
            var text = (p.name + ' ' + p.cadastre + ' ' + (PLOT_FOREST_LABELS[p.forestType] || '') + ' ' + p.district + ' ' + p.responsible).toLowerCase();
            return stateOk && forestOk && (!q || text.indexOf(q) >= 0);
        });
    }

    function updateStats() {
        var totalArea = plots.reduce(function(s, p) { return s + (p.area || 0); }, 0);
        var coniferous = plots.filter(function(p) { return p.forestType === 'coniferous'; }).length;
        var deciduous = plots.filter(function(p) { return p.forestType === 'deciduous'; }).length;
        var elT = document.getElementById('plotsStatTotal');
        var elA = document.getElementById('plotsStatArea');
        var elC = document.getElementById('plotsStatConiferous');
        var elD = document.getElementById('plotsStatDeciduous');
        if (elT) elT.textContent = plots.length;
        if (elA) elA.textContent = formatAreaHa(totalArea);
        if (elC) elC.textContent = coniferous;
        if (elD) elD.textContent = deciduous;
    }

    function openPlotDetail(plot, cardEl) {
        var meta = plotStateMeta(plot);
        document.getElementById('plotDetailTitle').textContent = plotDisplayName(plot);
        document.getElementById('plotDetailCadastre').textContent = 'Кадастр: ' + plot.cadastre;
        document.getElementById('plotDetailArea').textContent = plot.area + ' га';
        document.getElementById('plotDetailForest').textContent = PLOT_FOREST_LABELS[plot.forestType] || plot.forestType;
        document.getElementById('plotDetailDistrict').textContent = plot.district;
        document.getElementById('plotDetailResponsible').textContent = plot.responsible || '—';
        document.getElementById('plotDetailInspection').textContent = plot.lastInspection || '—';
        document.getElementById('plotDetailDensity').textContent = plot.density || '—';
        document.getElementById('plotDetailCoords').textContent = plot.coords || '—';
        document.getElementById('plotDetailDescription').textContent = plot.description || '';
        var statusEl = document.getElementById('plotDetailStatus');
        statusEl.textContent = meta.label;
        statusEl.className = 'badge ' + meta.badge;
        var photo = document.getElementById('plotDetailPhoto');
        photo.src = plotPhotoUrl(plot);
        photo.alt = plotDisplayName(plot);
        var restBlock = document.getElementById('plotDetailRestoration');
        if (plot.state === 'restoration' && plot.restorationPct > 0) {
            restBlock.style.display = 'block';
            document.getElementById('plotDetailRestorationPct').textContent = plot.restorationPct + '%';
            document.getElementById('plotDetailRestorationFill').style.width = plot.restorationPct + '%';
            if (plot.saplings) {
                document.getElementById('plotDetailDescription').textContent += ' Посажено саженцев: ' + formatAreaHa(plot.saplings) + '.';
            }
        } else {
            restBlock.style.display = 'none';
        }
        openMacModal(detailModal, cardEl);
    }

    function render() {
        var list = getFiltered();
        updateStats();
        grid.innerHTML = '';
        if (emptyEl) emptyEl.style.display = list.length ? 'none' : 'block';
        if (countLabel) {
            countLabel.textContent = list.length
                ? 'Показано ' + list.length + ' из ' + plots.length + ' участков • ' + formatAreaHa(list.reduce(function(s, p) { return s + p.area; }, 0)) + ' га'
                : '';
        }

        list.forEach(function(plot) {
            var meta = plotStateMeta(plot);
            var card = document.createElement('article');
            card.className = 'card registry-plot-card card-hover';
            card.setAttribute('tabindex', '0');
            card.setAttribute('role', 'button');

            var restHtml = '';
            if (plot.state === 'restoration' && plot.restorationPct > 0) {
                restHtml = '<div class="plot-card-progress mt-sm"><div class="progress-bar"><div class="progress-fill" style="width:' + plot.restorationPct + '%"></div></div><span class="text-caption">Восстановление ' + plot.restorationPct + '%</span></div>';
            }

            card.innerHTML =
                '<div class="registry-plot-photo-hero">' +
                    '<img src="' + plotPhotoUrl(plot) + '" alt="' + plotDisplayName(plot) + '" loading="lazy">' +
                    '<span class="registry-plot-forest-icon" aria-hidden="true">🌲</span>' +
                    '<span class="registry-employee-status badge ' + meta.badge + '">' + meta.label + '</span>' +
                '</div>' +
                '<div class="registry-plot-body">' +
                    '<p class="text-caption mb-xs">' + plot.id + ' • ' + plot.cadastre + '</p>' +
                    '<h4 class="mb-xs">' + plotDisplayName(plot) + '</h4>' +
                    '<p class="text-secondary text-small mb-sm">' + plot.area + ' га • ' + (PLOT_FOREST_LABELS[plot.forestType] || '') + '</p>' +
                    '<div class="flex flex-column gap-xs mb-sm">' +
                        '<span class="text-small">📍 ' + plot.district + '</span>' +
                        '<span class="text-small">👤 ' + (plot.responsible || '—') + '</span>' +
                    '</div>' +
                    restHtml +
                    '<span class="registry-employee-hint">Открыть участок →</span>' +
                '</div>';

            function openCard() { openPlotDetail(plot, card); }
            card.addEventListener('click', openCard);
            card.addEventListener('keydown', function(e) {
                if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); openCard(); }
            });
            grid.appendChild(card);
        });

        if (carouselWrapper) carouselWrapper.style.display = list.length ? '' : 'none';
        refreshRegistryCardsCarousel({
            viewport: carouselViewport,
            track: grid,
            prevBtn: carouselPrev,
            nextBtn: carouselNext,
            indicators: carouselIndicators,
            wrapper: carouselWrapper
        });
    }

    document.addEventListener('keydown', function(e) {
        if (e.key !== 'Escape') return;
        if (detailModal && detailModal.classList.contains('is-open')) closeMacModal(detailModal);
        else if (addModal && addModal.classList.contains('is-open')) closeMacModal(addModal);
    });

    render();
    });
}

// ===== Реестр проектов (сетка 2 + таблица, без карусели) =====
var PROJECT_DIRECTION_LABELS = {
    reforestation: 'Лесовосстановление',
    ecology: 'Экология',
    forestry: 'Лесное хозяйство',
    infrastructure: 'Инфраструктура',
    training: 'Обучение'
};

var PROJECT_DIRECTION_ICONS = {
    reforestation: '🌱',
    ecology: '💧',
    forestry: '🌲',
    infrastructure: '🏗️',
    training: '📋'
};

var PROJECT_STATUS_META = {
    active: { label: 'В работе', badge: 'badge-success' },
    completed: { label: 'Завершён', badge: 'badge-primary' },
    planned: { label: 'Планируется', badge: 'badge-warning' },
    paused: { label: 'На паузе', badge: 'badge-warning' }
};

var PROJECTS_REGISTRY_SEED = [
    { id: 'PR-2026-01', name: 'Посадка на участке «Восточный»', shortName: 'Посадка «Восточный»', direction: 'reforestation', dates: '01.03 — 30.06.2026', leader: 'Семенов И.А.', team: 8, status: 'active', progress: 62, zone: 'Участок «Восточный»', budget: '2,4 млн ₽', featured: true, description: 'Массовая посадка сосны и берёзы на 45 га. Контроль приживаемости и полив в засушливые периоды.' },
    { id: 'PR-2026-02', name: 'Экомониторинг водных объектов', shortName: 'Экомониторинг воды', direction: 'ecology', dates: '01.01 — 31.12.2026', leader: 'Сидорова М.А.', team: 4, status: 'active', progress: 40, zone: '6 точек отбора', budget: '890 тыс. ₽', featured: true, description: 'Ежеквартальный отбор проб и анализ качества воды. Сводные отчёты — в реестр документов.' },
    { id: 'PR-2026-03', name: 'Инвентаризация участка «Северный»', shortName: 'Инвентаризация «Северный»', direction: 'forestry', dates: '15.04 — 15.08.2026', leader: 'Иванов П.С.', team: 6, status: 'active', progress: 28, zone: 'Участок «Северный»', budget: '1,1 млн ₽', featured: false, description: 'Полевой обход, таксация и актуализация паспорта лесоучастка.' },
    { id: 'PR-2025-11', name: 'Модернизация склада №2', shortName: 'Модернизация склада №2', direction: 'infrastructure', dates: '10.09 — 20.12.2025', leader: 'Морозов Д.В.', team: 3, status: 'completed', progress: 100, zone: 'Склад №2', budget: '3,8 млн ₽', featured: false, description: 'Реконструкция навеса, вентиляция и зона хранения СИЗ.' },
    { id: 'PR-2026-04', name: 'Курс ТБ для новых сотрудников', shortName: 'Курс ТБ', direction: 'training', dates: '01.05 — 30.09.2026', leader: 'Морозов Д.В.', team: 2, status: 'planned', progress: 0, zone: 'Учебный класс', budget: '420 тыс. ₽', featured: false, description: 'Обязательный инструктаж и практикум по работе с механизацией.' },
    { id: 'PR-2025-08', name: 'Охрана зоны «Береговой»', shortName: 'Охрана «Береговой»', direction: 'ecology', dates: '01.06 — 31.12.2025', leader: 'Орлова Е.П.', team: 5, status: 'paused', progress: 55, zone: 'Заповедная зона', budget: '760 тыс. ₽', featured: false, description: 'Патрулирование и фиксация нарушений. Проект приостановлен до согласования с Росприроднадзором.' },
    { id: 'PR-2026-05', name: 'Санитарная рубка «Центральный»', shortName: 'Санрубка «Центральный»', direction: 'forestry', dates: '01.06 — 30.09.2026', leader: 'Иванов П.С.', team: 7, status: 'active', progress: 15, zone: 'Участок «Центральный»', budget: '1,9 млн ₽', featured: false, description: 'Выборочная санитарная рубка поражённых насаждений.' },
    { id: 'PR-2025-12', name: 'Благоустройство дорог лесничества', shortName: 'Дороги лесничества', direction: 'infrastructure', dates: '01.04 — 31.10.2025', leader: 'Морозов Д.В.', team: 4, status: 'completed', progress: 100, zone: 'Клинский район', budget: '5,2 млн ₽', featured: false, description: 'Гравийная подсыпка и разметка 12 км лесных дорог.' },
    { id: 'PR-2026-06', name: 'Цифровизация учёта древесины', shortName: 'Цифровой учёт', direction: 'infrastructure', dates: '15.02 — 31.12.2026', leader: 'Козлов А.Н.', team: 3, status: 'active', progress: 52, zone: 'Все участки', budget: '1,4 млн ₽', featured: false, description: 'Внедрение QR-маркировки партий и интеграция с внутренним реестром.' },
    { id: 'PR-2025-10', name: 'Закупка саженцев 2025', shortName: 'Закупка саженцев', direction: 'reforestation', dates: '01.02 — 30.04.2025', leader: 'Семенов И.А.', team: 2, status: 'completed', progress: 100, zone: 'Питомник', budget: '980 тыс. ₽', featured: false, description: 'Закупка 18 000 саженцев сосны и берёзы для весенней кампании.' },
    { id: 'PR-2026-07', name: 'Пожарно-профилактический комплекс', shortName: 'Пожарная профилактика', direction: 'forestry', dates: '01.03 — 15.11.2026', leader: 'Орлова Е.П.', team: 6, status: 'active', progress: 33, zone: 'Все районы', budget: '2,1 млн ₽', featured: false, description: 'Очистка минерализованных полос, ревизия огнетушителей и учения.' },
    { id: 'PR-2025-09', name: 'Мониторинг вредителей', shortName: 'Мониторинг вредителей', direction: 'ecology', dates: '01.05 — 30.11.2025', leader: 'Сидорова М.А.', team: 3, status: 'completed', progress: 100, zone: 'Дмитровский район', budget: '650 тыс. ₽', featured: false, description: 'Ловушки, отбор проб и карта очагов для плановой обработки.' }
];

function projectPhotoUrl(project) {
    if (project.photoUrl) return project.photoUrl;
    return 'https://picsum.photos/seed/' + encodeURIComponent(project.id) + '/640/360';
}

function loadProjectsRegistry() {
    return _loadRegistryLocal('leshoz_projects_registry', PROJECTS_REGISTRY_SEED);
}

function saveProjectsRegistry(list) {
    saveRegistryAsync('leshoz_projects_registry', list, function(data) {
        return LeshozDB.saveProjects(data);
    });
}

function projectStatusMeta(project) {
    return PROJECT_STATUS_META[project.status] || { label: '—', badge: 'badge-primary' };
}

function initRegistryProjects() {
    var featuredGrid = document.getElementById('projectsFeaturedGrid');
    var tableBody = document.getElementById('projectsTableBody');
    if (!featuredGrid || !tableBody) return;

    loadRegistryAsync('leshoz_projects_registry', PROJECTS_REGISTRY_SEED, function() {
        return LeshozDB.fetchProjects();
    }, function(projects) {
    var searchInput = document.getElementById('projectsSearch');
    var statusFilters = document.getElementById('projectsStatusFilters');
    var emptyEl = document.getElementById('projectsEmpty');
    var featuredEmpty = document.getElementById('projectsFeaturedEmpty');
    var countLabel = document.getElementById('projectsCountLabel');
    var detailModal = document.getElementById('projectDetailModal');
    var addModal = document.getElementById('projectAddModal');
    var addForm = document.getElementById('projectAddForm');
    var activeStatus = 'all';

    bindMacModal(detailModal, ['#projectDetailClose', '#projectDetailCloseBtn']);
    bindMacModal(addModal, ['#projectAddClose', '#projectAddCancel']);

    document.getElementById('projectsAddBtn').addEventListener('click', function() {
        macModalState.origin = null;
        openMacModal(addModal, null);
    });

    if (addForm) {
        addForm.addEventListener('submit', function(e) {
            e.preventDefault();
            var status = document.getElementById('addProjStatus').value;
            var dir = document.getElementById('addProjDirection').value;
            var name = document.getElementById('addProjName').value.trim();
            var progress = status === 'completed' ? 100 : (status === 'active' ? 5 : 0);
            var newProj = {
                id: 'PR-' + new Date().getFullYear() + '-' + String(Date.now()).slice(-2),
                name: name,
                shortName: name.length > 28 ? name.slice(0, 25) + '…' : name,
                direction: dir,
                dates: document.getElementById('addProjDates').value.trim(),
                leader: document.getElementById('addProjLeader').value.trim(),
                team: parseInt(document.getElementById('addProjTeam').value, 10) || 1,
                status: status,
                progress: progress,
                zone: '—',
                budget: '—',
                featured: false,
                description: document.getElementById('addProjDescription').value.trim() || 'Новый проект, добавлен в реестр.',
                photoUrl: document.getElementById('addProjPhotoUrl').value.trim() || ''
            };
            persistRegistryToDb(
                projects.concat([newProj]),
                function() { return LeshozDB.saveProjects([newProj]); },
                'leshoz_projects_registry',
                PROJECTS_REGISTRY_SEED,
                function() { return LeshozDB.fetchProjects(); },
                function(fresh) {
                    projects = fresh;
                    closeMacModal(addModal);
                    addForm.reset();
                    render();
                    if (typeof showNotification === 'function') {
                        showNotification('Проект «' + newProj.shortName + '» создан в базе', 'success');
                    }
                }
            );
        });
    }

    if (statusFilters) {
        statusFilters.querySelectorAll('[data-status]').forEach(function(btn) {
            btn.addEventListener('click', function() {
                statusFilters.querySelectorAll('[data-status]').forEach(function(b) { b.classList.remove('active-filter'); });
                this.classList.add('active-filter');
                activeStatus = this.getAttribute('data-status') || 'all';
                render();
            });
        });
    }

    if (searchInput) searchInput.addEventListener('input', render);

    document.querySelectorAll('#projectsStats .registry-stat-card').forEach(function(card) {
        card.style.cursor = 'pointer';
        card.addEventListener('click', function() {
            var stat = card.getAttribute('data-stat');
            activeStatus = stat === 'total' ? 'all' : stat;
            if (statusFilters) {
                statusFilters.querySelectorAll('[data-status]').forEach(function(b) { b.classList.remove('active-filter'); });
                var match = statusFilters.querySelector('[data-status="' + activeStatus + '"]');
                var allBtn = statusFilters.querySelector('[data-status="all"]');
                (match || allBtn).classList.add('active-filter');
            }
            render();
        });
    });

    document.getElementById('projectDetailReportBtn').addEventListener('click', function() {
        closeMacModal(detailModal);
        if (typeof showNotification === 'function') showNotification('Отчёт сформирован и сохранён в черновики', 'success');
    });
    document.getElementById('projectDetailTeamBtn').addEventListener('click', function() {
        if (typeof showNotification === 'function') showNotification('Состав команды открыт (демо)', 'info');
    });

    function getFiltered() {
        var q = searchInput ? searchInput.value.trim().toLowerCase() : '';
        return projects.filter(function(p) {
            var statusOk = activeStatus === 'all' || p.status === activeStatus;
            var text = (p.name + ' ' + p.shortName + ' ' + p.id + ' ' + (PROJECT_DIRECTION_LABELS[p.direction] || '') + ' ' + p.leader + ' ' + p.zone).toLowerCase();
            return statusOk && (!q || text.indexOf(q) >= 0);
        });
    }

    function updateStats() {
        var active = projects.filter(function(p) { return p.status === 'active'; }).length;
        var completed = projects.filter(function(p) { return p.status === 'completed'; }).length;
        var paused = projects.filter(function(p) { return p.status === 'paused'; }).length;
        var elT = document.getElementById('projStatTotal');
        var elA = document.getElementById('projStatActive');
        var elC = document.getElementById('projStatCompleted');
        var elP = document.getElementById('projStatPaused');
        if (elT) elT.textContent = projects.length;
        if (elA) elA.textContent = active;
        if (elC) elC.textContent = completed;
        if (elP) elP.textContent = paused;
    }

    function openProjectDetail(project, originEl) {
        var meta = projectStatusMeta(project);
        document.getElementById('projectDetailTitle').textContent = project.name;
        document.getElementById('projectDetailCode').textContent = project.id;
        document.getElementById('projectDetailSummary').textContent = PROJECT_DIRECTION_LABELS[project.direction] || project.direction;
        document.getElementById('projectDetailDirection').textContent = PROJECT_DIRECTION_LABELS[project.direction] || '—';
        document.getElementById('projectDetailDates').textContent = project.dates || '—';
        document.getElementById('projectDetailLeader').textContent = project.leader || '—';
        document.getElementById('projectDetailTeam').textContent = (project.team || 0) + ' чел.';
        document.getElementById('projectDetailZone').textContent = project.zone || '—';
        document.getElementById('projectDetailBudget').textContent = project.budget || '—';
        document.getElementById('projectDetailDescription').textContent = project.description || '';
        var statusEl = document.getElementById('projectDetailStatus');
        statusEl.textContent = meta.label;
        statusEl.className = 'badge ' + meta.badge;
        var photo = document.getElementById('projectDetailPhoto');
        photo.src = projectPhotoUrl(project);
        photo.alt = project.name;
        var progWrap = document.getElementById('projectDetailProgressWrap');
        var pct = project.progress || 0;
        if (project.status === 'planned') {
            progWrap.style.display = 'none';
        } else {
            progWrap.style.display = 'block';
            document.getElementById('projectDetailProgressPct').textContent = pct + '%';
            document.getElementById('projectDetailProgressFill').style.width = pct + '%';
        }
        openMacModal(detailModal, originEl);
    }

    function buildFeaturedCard(project) {
        var meta = projectStatusMeta(project);
        var card = document.createElement('article');
        card.className = 'card registry-project-card card-hover';
        card.setAttribute('tabindex', '0');
        card.setAttribute('role', 'button');

        var progressHtml = '';
        if (project.status !== 'planned') {
            progressHtml =
                '<div class="registry-project-progress mt-md">' +
                    '<div class="progress-bar"><div class="progress-fill" style="width:' + (project.progress || 0) + '%"></div></div>' +
                    '<p class="text-caption mt-xs">Прогресс: ' + (project.progress || 0) + '%</p>' +
                '</div>';
        }

        var icon = PROJECT_DIRECTION_ICONS[project.direction] || '📁';
        card.innerHTML =
            '<div class="registry-project-photo">' +
                '<img src="' + projectPhotoUrl(project) + '" alt="" loading="lazy">' +
                '<span class="registry-project-photo-icon" aria-hidden="true">' + icon + '</span>' +
            '</div>' +
            '<div class="registry-project-body">' +
                '<div class="flex flex-between mb-sm">' +
                    '<h4>' + project.name + '</h4>' +
                    '<span class="badge ' + meta.badge + '">' + meta.label + '</span>' +
                '</div>' +
                '<p class="text-secondary text-small mb-md">' + (project.description || '').slice(0, 120) + (project.description && project.description.length > 120 ? '…' : '') + '</p>' +
                '<div class="flex flex-between text-small mb-xs">' +
                    '<span class="text-secondary">Руководитель</span>' +
                    '<strong>' + project.leader + '</strong>' +
                '</div>' +
                '<div class="flex flex-between text-small">' +
                    '<span class="text-secondary">Участники</span>' +
                    '<span>' + project.team + ' человек</span>' +
                '</div>' +
                progressHtml +
                '<span class="registry-employee-hint">Открыть проект →</span>' +
            '</div>';

        function openCard() { openProjectDetail(project, card); }
        card.addEventListener('click', openCard);
        card.addEventListener('keydown', function(e) {
            if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); openCard(); }
        });
        return card;
    }

    function renderFeatured(list) {
        featuredGrid.innerHTML = '';
        var featured = list.filter(function(p) { return p.featured; });
        var toShow = featured.length ? featured.slice(0, 2) : list.filter(function(p) { return p.status === 'active'; }).slice(0, 2);
        if (!toShow.length) toShow = list.slice(0, 2);

        if (featuredEmpty) featuredEmpty.style.display = toShow.length ? 'none' : 'block';
        toShow.forEach(function(p) {
            featuredGrid.appendChild(buildFeaturedCard(p));
        });
    }

    function renderTable(list) {
        tableBody.innerHTML = '';
        list.forEach(function(p) {
            var meta = projectStatusMeta(p);
            var tr = document.createElement('tr');
            tr.className = 'registry-table-row';
            tr.setAttribute('tabindex', '0');
            tr.setAttribute('role', 'button');
            tr.innerHTML =
                '<td>' + p.id + '</td>' +
                '<td><strong>' + (p.shortName || p.name) + '</strong></td>' +
                '<td>' + (PROJECT_DIRECTION_LABELS[p.direction] || p.direction) + '</td>' +
                '<td>' + p.dates + '</td>' +
                '<td>' + p.leader + '</td>' +
                '<td>' + p.team + ' чел.</td>' +
                '<td><span class="badge ' + meta.badge + '">' + meta.label + '</span></td>';

            function openRow() { openProjectDetail(p, tr); }
            tr.addEventListener('click', openRow);
            tr.addEventListener('keydown', function(e) {
                if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); openRow(); }
            });
            tableBody.appendChild(tr);
        });
    }

    function render() {
        var list = getFiltered();
        updateStats();
        renderFeatured(list);
        renderTable(list);
        if (emptyEl) emptyEl.style.display = list.length ? 'none' : 'block';
        if (countLabel) {
            countLabel.textContent = list.length
                ? 'Показано ' + list.length + ' из ' + projects.length + ' проектов'
                : '';
        }
    }

    document.addEventListener('keydown', function(e) {
        if (e.key !== 'Escape') return;
        if (detailModal && detailModal.classList.contains('is-open')) closeMacModal(detailModal);
        else if (addModal && addModal.classList.contains('is-open')) closeMacModal(addModal);
    });

    render();
    });
}

// Инициализация карусели с эффектом стопки
function initStackCarousel() {
    const carousel = document.getElementById('stackCarousel');
    if (!carousel) return;
    
    const cards = carousel.querySelectorAll('.stack-card');
    const prevBtn = document.getElementById('stackCarouselPrev');
    const nextBtn = document.getElementById('stackCarouselNext');
    const indicatorsContainer = document.getElementById('stackCarouselIndicators');
    
    if (cards.length === 0) return;
    
    let currentIndex = 0;
    let isAnimating = false;
    
    // Создаем индикаторы
    if (indicatorsContainer) {
        cards.forEach((_, index) => {
            const indicator = document.createElement('span');
            indicator.className = 'stack-carousel-indicator';
            if (index === 0) indicator.classList.add('active');
            indicator.setAttribute('data-index', index);
            indicator.setAttribute('aria-label', `Перейти к слайду ${index + 1}`);
            indicatorsContainer.appendChild(indicator);
        });
    }
    
    // Функция обновления позиций карточек
    function updateCards() {
        if (isAnimating) return;
        isAnimating = true;
        
        cards.forEach((card, index) => {
            const cardIndex = parseInt(card.getAttribute('data-index'), 10);
            // Вычисляем относительную позицию карточки относительно текущей активной
            let relativePos = cardIndex - currentIndex;
            
            // Нормализуем позицию для циклического перехода
            if (relativePos > cards.length / 2) {
                relativePos = relativePos - cards.length;
            } else if (relativePos < -cards.length / 2) {
                relativePos = relativePos + cards.length;
            }
            
            // Удаляем класс active со всех карточек
            card.classList.remove('active');
            
            // Применяем трансформации в зависимости от позиции
            if (relativePos === 0) {
                // Активная карточка (впереди)
                card.classList.add('active');
                card.style.transform = 'translateX(0) translateZ(50px) rotateY(0deg) scale(1.05)';
                card.style.zIndex = '10';
                card.style.opacity = '1';
            } else if (relativePos === 1) {
                // Справа от активной
                card.style.transform = 'translateX(30px) translateZ(-50px) rotateY(-5deg) scale(0.95)';
                card.style.zIndex = '5';
                card.style.opacity = '0.9';
            } else if (relativePos === -1) {
                // Слева от активной
                card.style.transform = 'translateX(-30px) translateZ(-50px) rotateY(5deg) scale(0.95)';
                card.style.zIndex = '5';
                card.style.opacity = '0.9';
            } else if (relativePos === 2) {
                card.style.transform = 'translateX(60px) translateZ(-100px) rotateY(-10deg) scale(0.9)';
                card.style.zIndex = '4';
                card.style.opacity = '0.8';
            } else if (relativePos === -2) {
                card.style.transform = 'translateX(-60px) translateZ(-100px) rotateY(10deg) scale(0.9)';
                card.style.zIndex = '4';
                card.style.opacity = '0.8';
            } else if (relativePos === 3) {
                card.style.transform = 'translateX(90px) translateZ(-150px) rotateY(-15deg) scale(0.85)';
                card.style.zIndex = '3';
                card.style.opacity = '0.7';
            } else if (relativePos === -3) {
                card.style.transform = 'translateX(-90px) translateZ(-150px) rotateY(15deg) scale(0.85)';
                card.style.zIndex = '3';
                card.style.opacity = '0.7';
            } else {
                // Карточки дальше - скрываем
                card.style.transform = 'translateX(0) translateZ(-200px) rotateY(0deg) scale(0.8)';
                card.style.zIndex = '1';
                card.style.opacity = '0.5';
            }
        });
        
        // Обновляем индикаторы
        if (indicatorsContainer) {
            const indicators = indicatorsContainer.querySelectorAll('.stack-carousel-indicator');
            indicators.forEach((indicator, index) => {
                if (index === currentIndex) {
                    indicator.classList.add('active');
                } else {
                    indicator.classList.remove('active');
                }
            });
        }
        
        // Обновляем состояние кнопок
        if (prevBtn) {
            prevBtn.disabled = currentIndex === 0;
            prevBtn.classList.toggle('disabled', currentIndex === 0);
        }
        if (nextBtn) {
            nextBtn.disabled = currentIndex === cards.length - 1;
            nextBtn.classList.toggle('disabled', currentIndex === cards.length - 1);
        }
        
        setTimeout(() => {
            isAnimating = false;
        }, 600);
    }
    
    // Функция перехода к следующей карточке
    function goToNext() {
        if (isAnimating || currentIndex >= cards.length - 1) return;
        currentIndex++;
        updateCards();
    }
    
    // Функция перехода к предыдущей карточке
    function goToPrev() {
        if (isAnimating || currentIndex <= 0) return;
        currentIndex--;
        updateCards();
    }
    
    // Функция перехода к конкретной карточке
    function goToIndex(index) {
        if (isAnimating || index < 0 || index >= cards.length || index === currentIndex) return;
        currentIndex = index;
        updateCards();
    }
    
    // Обработчики кнопок
    if (prevBtn) {
        prevBtn.addEventListener('click', (e) => {
            e.preventDefault();
            e.stopPropagation();
            goToPrev();
        });
    }
    
    if (nextBtn) {
        nextBtn.addEventListener('click', (e) => {
            e.preventDefault();
            e.stopPropagation();
            goToNext();
        });
    }
    
    // Обработчики индикаторов
    if (indicatorsContainer) {
        const indicators = indicatorsContainer.querySelectorAll('.stack-carousel-indicator');
        indicators.forEach((indicator, index) => {
            indicator.addEventListener('click', (e) => {
                e.preventDefault();
                e.stopPropagation();
                goToIndex(index);
            });
        });
    }
    
    // Поддержка клавиатуры
    document.addEventListener('keydown', (e) => {
        if (!carousel.closest('body')) return;
        
        if (e.key === 'ArrowLeft') {
            e.preventDefault();
            goToPrev();
        } else if (e.key === 'ArrowRight') {
            e.preventDefault();
            goToNext();
        }
    });
    
    // Поддержка свайпов на мобильных устройствах
    let touchStartX = 0;
    let touchEndX = 0;
    
    carousel.addEventListener('touchstart', (e) => {
        touchStartX = e.changedTouches[0].screenX;
    }, { passive: true });
    
    carousel.addEventListener('touchend', (e) => {
        touchEndX = e.changedTouches[0].screenX;
        handleSwipe();
    }, { passive: true });
    
    function handleSwipe() {
        const swipeThreshold = 50;
        const diff = touchStartX - touchEndX;
        
        if (Math.abs(diff) > swipeThreshold) {
            if (diff > 0) {
                // Свайп влево - следующая карточка
                goToNext();
            } else {
                // Свайп вправо - предыдущая карточка
                goToPrev();
            }
        }
    }
    
    // Клик по карточке — открыть подробности категории
    cards.forEach((card) => {
        card.addEventListener('click', (e) => {
            e.preventDefault();
            e.stopPropagation();
            const index = parseInt(card.getAttribute('data-index'), 10);
            const categoryId = card.getAttribute('data-category');
            const needsRotate = !isNaN(index) && index !== currentIndex;
            if (needsRotate) {
                goToIndex(index);
            }
            if (categoryId) {
                setTimeout(function() {
                    openStackCategoryModal(categoryId, card);
                }, needsRotate ? 450 : 0);
            }
        });
    });

    initStackCategoryModal();

    // Инициализация - устанавливаем первую карточку как активную
    cards.forEach((card, index) => {
        if (index === 0) {
            card.classList.add('active');
        }
    });
    
    updateCards();
}

// ===== КАЛЕНДАРЬ ГРАФИКА СМЕН =====
function initScheduleCalendar() {
    const calendarGrid = document.getElementById('calendarGrid');
    const monthTitle = document.getElementById('calendarMonthTitle');
    const prevBtn = document.getElementById('calendarPrevBtn');
    const nextBtn = document.getElementById('calendarNextBtn');
    const todayBtn = document.getElementById('calendarTodayBtn');
    const requestChangeBtn = document.getElementById('requestChangeBtn');

    if (!calendarGrid || !monthTitle) return;

    let currentDate = new Date();
    let selectedDate = null;
    let workShifts = {};
    let allShifts = [];
    let scheduleRequests = [];
    let historyFilter = 'current';
    let userEmail = '';

    const monthNames = [
        'Январь', 'Февраль', 'Март', 'Апрель', 'Май', 'Июнь',
        'Июль', 'Август', 'Сентябрь', 'Октябрь', 'Ноябрь', 'Декабрь'
    ];
    const dayNames = ['Пн', 'Вт', 'Ср', 'Чт', 'Пт', 'Сб', 'Вс'];
    const SHIFT_TYPE_LABELS = {
        day: 'Дневная',
        night: 'Ночная',
        off: 'Выходной'
    };
    const REQUEST_TYPE_LABELS = {
        swap: 'Замена смены',
        cancel: 'Отмена смены',
        change: 'Изменение времени',
        other: 'Другое'
    };

    function pad2(n) {
        return String(n).padStart(2, '0');
    }

    function formatDateKey(year, month, day) {
        return year + '-' + pad2(month + 1) + '-' + pad2(day);
    }

    function formatDateKeyFromDate(date) {
        return formatDateKey(date.getFullYear(), date.getMonth(), date.getDate());
    }

    function parseShiftDate(dateStr) {
        if (!dateStr) return null;
        var parts = dateStr.split('-');
        if (parts.length !== 3) return null;
        return new Date(parseInt(parts[0], 10), parseInt(parts[1], 10) - 1, parseInt(parts[2], 10));
    }

    function mapDbShift(row) {
        var shiftType = row.shift_type || 'day';
        return {
            type: shiftType === 'off' ? 'off' : 'work',
            shiftType: shiftType,
            time: row.time_range || '—',
            location: row.notes || '—',
            title: row.title || SHIFT_TYPE_LABELS[shiftType] || 'Смена',
            status: row.status || 'planned',
            dateKey: row.shift_date
        };
    }

    function buildShiftsMap(rows) {
        var map = {};
        (rows || []).forEach(function (row) {
            if (row.shift_date) {
                map[row.shift_date] = mapDbShift(row);
            }
        });
        return map;
    }

    function isWeekend(year, month, day) {
        const date = new Date(year, month, day);
        const dayOfWeek = date.getDay();
        return dayOfWeek === 0 || dayOfWeek === 6;
    }

    function isToday(year, month, day) {
        const today = new Date();
        return year === today.getFullYear() &&
               month === today.getMonth() &&
               day === today.getDate();
    }

    function getDaysInMonth(year, month) {
        return new Date(year, month + 1, 0).getDate();
    }

    function getFirstDayOfWeek(year, month) {
        const firstDay = new Date(year, month, 1);
        const dayOfWeek = firstDay.getDay();
        return dayOfWeek === 0 ? 7 : dayOfWeek;
    }

    function getShiftInfo(year, month, day) {
        const dateKey = formatDateKey(year, month, day);
        if (workShifts[dateKey]) {
            return workShifts[dateKey];
        }
        if (!isWeekend(year, month, day)) {
            return {
                type: 'work',
                shiftType: 'day',
                time: '08:00 — 17:00',
                location: 'По графику',
                title: 'Рабочий день',
                status: 'planned'
            };
        }
        return null;
    }

    function formatShiftDateLabel(dateKey) {
        var date = parseShiftDate(dateKey);
        if (!date) return dateKey || '—';
        return date.toLocaleDateString('ru-RU', { day: 'numeric', month: 'long', year: 'numeric' });
    }

    function getShiftStatusBadge(shift, dateKey) {
        var todayKey = formatDateKeyFromDate(new Date());
        if (shift.status === 'active' || dateKey === todayKey) {
            return { text: 'Текущая', className: 'badge badge-primary' };
        }
        if (dateKey < todayKey) {
            return { text: 'Выполнено', className: 'badge badge-success' };
        }
        return { text: 'Запланировано', className: 'badge' };
    }

    function renderCurrentShift() {
        var dateEl = document.getElementById('currentShiftDate');
        var timeEl = document.getElementById('currentShiftTime');
        var locEl = document.getElementById('currentShiftLocation');
        var typeEl = document.getElementById('currentShiftType');
        if (!dateEl) return;

        var todayKey = formatDateKeyFromDate(new Date());
        var shiftRow = allShifts.find(function (s) { return s.status === 'active'; }) ||
            allShifts.find(function (s) { return s.shift_date === todayKey; });
        var shift = shiftRow ? mapDbShift(shiftRow) : workShifts[todayKey];

        if (!shift || shift.type === 'off') {
            dateEl.textContent = '—';
            timeEl.textContent = '—';
            locEl.textContent = '—';
            typeEl.textContent = shift && shift.type === 'off' ? 'Выходной' : 'Нет смены на сегодня';
            return;
        }

        dateEl.textContent = formatShiftDateLabel(shiftRow ? shiftRow.shift_date : todayKey);
        timeEl.textContent = shift.time;
        locEl.textContent = shift.location;
        typeEl.textContent = shift.title || SHIFT_TYPE_LABELS[shift.shiftType] || 'Смена';
    }

    function filterShiftsForHistory() {
        var today = new Date();
        today.setHours(0, 0, 0, 0);
        var todayKey = formatDateKeyFromDate(today);
        var currentMonth = today.getMonth();
        var currentYear = today.getFullYear();

        return allShifts
            .filter(function (row) {
                if (!row.shift_date || row.shift_type === 'off') return false;
                if (row.shift_date > todayKey) return false;
                if (historyFilter === 'all') return true;
                var d = parseShiftDate(row.shift_date);
                if (!d) return false;
                if (historyFilter === 'current') {
                    return d.getMonth() === currentMonth && d.getFullYear() === currentYear;
                }
                if (historyFilter === 'prev') {
                    var prevMonth = currentMonth === 0 ? 11 : currentMonth - 1;
                    var prevYear = currentMonth === 0 ? currentYear - 1 : currentYear;
                    return d.getMonth() === prevMonth && d.getFullYear() === prevYear;
                }
                return true;
            })
            .sort(function (a, b) {
                return b.shift_date.localeCompare(a.shift_date);
            });
    }

    function renderShiftHistory() {
        var container = document.getElementById('shiftHistoryList');
        if (!container) return;

        var rows = filterShiftsForHistory();
        if (!rows.length) {
            container.innerHTML = '<p class="text-secondary text-small">Нет смен за выбранный период</p>';
            return;
        }

        container.innerHTML = rows.map(function (row) {
            var shift = mapDbShift(row);
            var badge = getShiftStatusBadge(shift, row.shift_date);
            return (
                '<div class="flex flex-between" style="padding: var(--spacing-md); background: var(--color-earth-light); border-radius: var(--radius-md);">' +
                    '<div>' +
                        '<strong>' + formatShiftDateLabel(row.shift_date) + '</strong>' +
                        '<p class="text-small text-secondary">' + shift.time + ' • ' + shift.location + '</p>' +
                    '</div>' +
                    '<span class="' + badge.className + '">' + badge.text + '</span>' +
                '</div>'
            );
        }).join('');
    }

    function renderScheduleRequests() {
        var container = document.getElementById('scheduleRequestsList');
        if (!container) return;

        if (!scheduleRequests.length) {
            container.innerHTML = '<p class="text-secondary text-small">Нет запросов на изменение графика</p>';
            return;
        }

        container.innerHTML = scheduleRequests.map(function (req) {
            var payload = req.payload || {};
            var title = req.title || payload.title || REQUEST_TYPE_LABELS[payload.requestType] || 'Запрос изменения графика';
            var submitted = req.submitted_at
                ? new Date(req.submitted_at).toLocaleDateString('ru-RU', { day: 'numeric', month: 'long', year: 'numeric' })
                : '—';
            var reason = req.description || payload.description || payload.requestReason || '';
            return (
                '<div class="card mb-md">' +
                    '<div class="flex flex-between mb-sm">' +
                        '<div>' +
                            '<h4>' + title + '</h4>' +
                            '<p class="text-caption">Запрошено ' + submitted + '</p>' +
                        '</div>' +
                        '<span class="badge">На рассмотрении</span>' +
                    '</div>' +
                    (reason ? '<p class="text-secondary text-small">' + reason + '</p>' : '') +
                '</div>'
            );
        }).join('');
    }

    function isScheduleSubmissionRow(s) {
        if (typeof LeshozDB !== 'undefined' && typeof LeshozDB.isScheduleSubmission === 'function') {
            return LeshozDB.isScheduleSubmission(s);
        }
        if (!s) return false;
        if (s.form_type === 'schedule') return true;
        var p = s.payload || {};
        return p.formKind === 'schedule' || !!(p.requestType && (p.requestReason || p.selectedDate));
    }

    function getSubmissionEmailRow(s) {
        if (typeof LeshozDB !== 'undefined' && typeof LeshozDB.getSubmissionEmail === 'function') {
            return LeshozDB.getSubmissionEmail(s);
        }
        return (s && (s.email || (s.payload && s.payload.email))) || '';
    }

    function loadScheduleData() {
        if (typeof LeshozDB !== 'undefined' && LeshozDB.isEnabled()) {
            return LeshozDB.getCurrentEmail().then(function (email) {
                userEmail = email || '';
                return Promise.all([
                    LeshozDB.fetchScheduleShifts(userEmail),
                    LeshozDB.fetchSubmissions()
                ]).then(function (results) {
                    allShifts = results[0] || [];
                    workShifts = buildShiftsMap(allShifts);
                    scheduleRequests = (results[1] || []).filter(function (s) {
                        if (!isScheduleSubmissionRow(s)) return false;
                        if (!userEmail) return true;
                        var subEmail = getSubmissionEmailRow(s);
                        return !subEmail || subEmail === userEmail;
                    });
                });
            }).catch(function (err) {
                if (typeof DEBUG !== 'undefined' && DEBUG) console.warn('loadScheduleData:', err);
                allShifts = [];
                workShifts = {};
                scheduleRequests = [];
            });
        }
        return Promise.resolve();
    }

    function refreshScheduleUI() {
        renderCurrentShift();
        renderShiftHistory();
        renderScheduleRequests();
        renderCalendar();
    }

    function updateMonthTitle() {
        const month = monthNames[currentDate.getMonth()];
        const year = currentDate.getFullYear();
        monthTitle.textContent = month + ' ' + year;
    }

    function renderCalendar() {
        const year = currentDate.getFullYear();
        const month = currentDate.getMonth();
        const daysInMonth = getDaysInMonth(year, month);
        const firstDayOfWeek = getFirstDayOfWeek(year, month);

        calendarGrid.innerHTML = '';

        dayNames.forEach(function (dayName) {
            const header = document.createElement('div');
            header.className = 'calendar-day-header';
            header.textContent = dayName;
            calendarGrid.appendChild(header);
        });

        for (let i = 1; i < firstDayOfWeek; i++) {
            const emptyDay = document.createElement('div');
            emptyDay.className = 'calendar-day empty';
            calendarGrid.appendChild(emptyDay);
        }

        for (let day = 1; day <= daysInMonth; day++) {
            const dayElement = document.createElement('div');
            dayElement.className = 'calendar-day';
            dayElement.textContent = day;

            const shiftInfo = getShiftInfo(year, month, day);
            const isWeekendDay = isWeekend(year, month, day);
            const isTodayDay = isToday(year, month, day);

            if (isTodayDay) {
                dayElement.classList.add('current-day');
            }

            if (shiftInfo && shiftInfo.type === 'work') {
                dayElement.classList.add('work-day');
            } else if ((shiftInfo && shiftInfo.type === 'off') || isWeekendDay) {
                dayElement.classList.add('day-off');
            }

            dayElement.addEventListener('click', function (e) {
                e.stopPropagation();
                const prevSelected = calendarGrid.querySelector('.calendar-day.selected');
                if (prevSelected) prevSelected.classList.remove('selected');
                dayElement.classList.add('selected');
                selectedDate = new Date(year, month, day);
                showDayInfoCard(selectedDate, shiftInfo, isWeekendDay, dayElement);
            });

            calendarGrid.appendChild(dayElement);
        }

        const totalCells = 42;
        const filledCells = firstDayOfWeek - 1 + daysInMonth;
        const remainingCells = totalCells - filledCells;
        for (let i = 0; i < remainingCells && filledCells + i < totalCells; i++) {
            const emptyDay = document.createElement('div');
            emptyDay.className = 'calendar-day empty';
            calendarGrid.appendChild(emptyDay);
        }
    }

    function goToPreviousMonth() {
        currentDate.setMonth(currentDate.getMonth() - 1);
        updateMonthTitle();
        renderCalendar();
    }

    function goToNextMonth() {
        currentDate.setMonth(currentDate.getMonth() + 1);
        updateMonthTitle();
        renderCalendar();
    }

    function goToToday() {
        currentDate = new Date();
        selectedDate = null;
        updateMonthTitle();
        renderCalendar();
    }

    function showDayInfoCard(date, shiftInfo, isWeekendDay, dayElement) {
        const dayInfoCard = document.getElementById('dayInfoCard');
        const dayInfoDate = document.getElementById('dayInfoDate');
        const dayInfoType = document.getElementById('dayInfoType');
        const dayInfoDetails = document.getElementById('dayInfoDetails');
        if (!dayInfoCard) return;

        dayInfoDate.textContent = date.toLocaleDateString('ru-RU', {
            day: 'numeric', month: 'long', year: 'numeric', weekday: 'long'
        });

        let typeText = 'Выходной';
        let typeClass = 'badge';
        if (shiftInfo && shiftInfo.type === 'work') {
            typeText = shiftInfo.title || 'Рабочий день';
            typeClass = 'badge badge-primary';
        } else if (shiftInfo && shiftInfo.type === 'off') {
            typeText = 'Выходной';
        } else if (!isWeekendDay) {
            typeText = 'Рабочий день';
            typeClass = 'badge badge-primary';
        }

        dayInfoType.textContent = typeText;
        dayInfoType.className = typeClass;

        if (shiftInfo && shiftInfo.type === 'work') {
            dayInfoDetails.innerHTML =
                '<p><strong>Время:</strong> ' + shiftInfo.time + '</p>' +
                '<p><strong>Место:</strong> ' + shiftInfo.location + '</p>';
        } else if (shiftInfo && shiftInfo.type === 'off') {
            dayInfoDetails.innerHTML = '<p>' + (shiftInfo.title || 'Выходной день') + '</p>';
        } else {
            dayInfoDetails.innerHTML = '<p>' + (isWeekendDay ? 'Выходной день' : 'Данные не указаны') + '</p>';
        }

        const rect = dayElement.getBoundingClientRect();
        const cardWidth = 320;
        const cardHeight = 200;
        let left = rect.left + rect.width / 2 - cardWidth / 2;
        let top = rect.bottom + 10;
        if (left < 20) left = 20;
        if (left + cardWidth > window.innerWidth - 20) left = window.innerWidth - cardWidth - 20;
        if (top + cardHeight > window.innerHeight - 20) top = rect.top - cardHeight - 10;

        dayInfoCard.style.left = left + 'px';
        dayInfoCard.style.top = top + 'px';
        dayInfoCard.style.display = 'block';
        setTimeout(function () {
            dayInfoCard.style.visibility = 'visible';
            dayInfoCard.style.opacity = '1';
        }, 10);
    }

    function hideDayInfoCard() {
        const dayInfoCard = document.getElementById('dayInfoCard');
        if (dayInfoCard) {
            dayInfoCard.style.opacity = '0';
            dayInfoCard.style.visibility = 'hidden';
            setTimeout(function () { dayInfoCard.style.display = 'none'; }, 200);
        }
    }

    function openRequestChangeModal(date) {
        const modal = document.getElementById('requestChangeModal');
        const selectedDateInput = document.getElementById('selectedDateInput');
        const selectedDateIso = document.getElementById('selectedDateIso');
        if (!modal || !selectedDateInput) return;

        const dateStr = date.toLocaleDateString('ru-RU', {
            day: 'numeric', month: 'long', year: 'numeric'
        });
        selectedDateInput.value = dateStr;
        if (selectedDateIso) {
            selectedDateIso.value = formatDateKeyFromDate(date);
        }

        modal.style.display = 'flex';
        document.body.style.overflow = 'hidden';
        hideDayInfoCard();
    }

    function closeRequestChangeModal() {
        const modal = document.getElementById('requestChangeModal');
        if (modal) {
            modal.style.display = 'none';
            document.body.style.overflow = '';
            const form = document.getElementById('requestChangeForm');
            if (form) form.reset();
            const swapDateContainer = document.getElementById('swapDateContainer');
            if (swapDateContainer) swapDateContainer.style.display = 'none';
        }
    }

    function handleRequestChange() {
        if (selectedDate) {
            openRequestChangeModal(selectedDate);
            return;
        }
        selectedDate = new Date();
        openRequestChangeModal(selectedDate);
        if (typeof showNotification === 'function') {
            showNotification('Выбрана сегодняшняя дата. Можно изменить, кликнув по нужному дню в календаре.', 'info');
        }
    }

    if (prevBtn) {
        prevBtn.addEventListener('click', function (e) {
            e.preventDefault();
            goToPreviousMonth();
        });
    }
    if (nextBtn) {
        nextBtn.addEventListener('click', function (e) {
            e.preventDefault();
            goToNextMonth();
        });
    }
    if (todayBtn) {
        todayBtn.addEventListener('click', function (e) {
            e.preventDefault();
            goToToday();
        });
    }
    if (requestChangeBtn) {
        requestChangeBtn.addEventListener('click', function (e) {
            e.preventDefault();
            handleRequestChange();
        });
    }

    const dayInfoClose = document.getElementById('dayInfoClose');
    if (dayInfoClose) {
        dayInfoClose.addEventListener('click', function (e) {
            e.stopPropagation();
            hideDayInfoCard();
        });
    }

    const selectDayBtn = document.getElementById('selectDayBtn');
    if (selectDayBtn) {
        selectDayBtn.addEventListener('click', function (e) {
            e.stopPropagation();
            if (selectedDate) openRequestChangeModal(selectedDate);
        });
    }

    document.addEventListener('click', function (e) {
        const dayInfoCard = document.getElementById('dayInfoCard');
        if (dayInfoCard &&
            dayInfoCard.style.display === 'block' &&
            !dayInfoCard.contains(e.target) &&
            !e.target.closest('.calendar-day')) {
            hideDayInfoCard();
        }
    });

    const modalCloseBtn = document.getElementById('modalCloseBtn');
    if (modalCloseBtn) {
        modalCloseBtn.addEventListener('click', function (e) {
            e.preventDefault();
            closeRequestChangeModal();
        });
    }

    const cancelRequestBtn = document.getElementById('cancelRequestBtn');
    if (cancelRequestBtn) {
        cancelRequestBtn.addEventListener('click', function (e) {
            e.preventDefault();
            closeRequestChangeModal();
        });
    }

    const requestChangeModal = document.getElementById('requestChangeModal');
    if (requestChangeModal) {
        requestChangeModal.addEventListener('click', function (e) {
            if (e.target === requestChangeModal) closeRequestChangeModal();
        });
    }

    const requestType = document.getElementById('requestType');
    const swapDateContainer = document.getElementById('swapDateContainer');
    if (requestType && swapDateContainer) {
        requestType.addEventListener('change', function () {
            swapDateContainer.style.display = requestType.value === 'swap' ? 'block' : 'none';
        });
    }

    const historyFilters = document.getElementById('shiftHistoryFilters');
    if (historyFilters) {
        historyFilters.addEventListener('click', function (e) {
            var btn = e.target.closest('[data-filter]');
            if (!btn) return;
            historyFilter = btn.getAttribute('data-filter') || 'current';
            historyFilters.querySelectorAll('[data-filter]').forEach(function (b) {
                b.classList.toggle('active-filter', b === btn);
            });
            renderShiftHistory();
        });
    }

    const requestChangeForm = document.getElementById('requestChangeForm');
    if (requestChangeForm) {
        requestChangeForm.addEventListener('submit', function (e) {
            e.preventDefault();

            var selectedDateInput = document.getElementById('selectedDateInput');
            var selectedDateIso = document.getElementById('selectedDateIso');
            var reasonEl = document.getElementById('requestReason');
            var swapDateEl = document.getElementById('swapDateInput');

            if (!requestType || !requestType.value) {
                if (typeof showNotification === 'function') {
                    showNotification('Выберите тип запроса', 'error');
                }
                return;
            }
            if (!reasonEl || !reasonEl.value.trim()) {
                if (typeof showNotification === 'function') {
                    showNotification('Укажите причину запроса', 'error');
                }
                return;
            }

            var formData = {
                selectedDate: selectedDateIso ? selectedDateIso.value : '',
                selectedDateLabel: selectedDateInput ? selectedDateInput.value : '',
                requestType: requestType.value,
                requestReason: reasonEl.value.trim(),
                swapDate: swapDateEl && swapDateEl.value ? swapDateEl.value : null,
                email: userEmail
            };

            var submitBtn = requestChangeForm.querySelector('button[type="submit"]');
            if (submitBtn) {
                submitBtn.disabled = true;
                submitBtn.textContent = 'Отправка…';
            }

            submitFormToAPI(formData, 'schedule').then(function (result) {
                if (result.ok) {
                    if (typeof showNotification === 'function') {
                        showNotification('Запрос на изменение графика успешно отправлен!', 'success');
                    }
                    closeRequestChangeModal();
                    return loadScheduleData().then(refreshScheduleUI);
                }
                var msg = (result.data && result.data.message) ? result.data.message : 'Не удалось отправить запрос';
                if (typeof showNotification === 'function') showNotification(msg, 'error');
            }).catch(function (err) {
                var msg = (err && err.message) ? err.message : 'Не удалось отправить запрос';
                if (typeof showNotification === 'function') showNotification(msg, 'error');
            }).finally(function () {
                if (submitBtn) {
                    submitBtn.disabled = false;
                    submitBtn.textContent = 'Отправить запрос';
                }
            });
        });
    }

    updateMonthTitle();
    loadScheduleData().then(refreshScheduleUI);
}

// ===== РАЗДЕЛ «ОТЧЕТЫ» (tools-reports.html) =====

var REPORTS_CATEGORY_TITLES = {
    operational: 'Операционные отчеты',
    analytical: 'Аналитические отчеты',
    financial: 'Финансовые отчеты'
};

var REPORTS_DEPARTMENT_LABELS = {
    all: 'Все отделы',
    forest: 'Лесное хозяйство',
    ecology: 'Экология',
    admin: 'Администрация',
    tech: 'Технический отдел'
};

function normalizeReportDepartment(dept) {
    var key = String(dept || '').trim().toLowerCase();
    var map = {
        forest: 'forest',
        forestry: 'forest',
        reforestation: 'forest',
        ecology: 'ecology',
        admin: 'admin',
        administration: 'admin',
        tech: 'tech',
        safety: 'tech',
        all: 'all'
    };
    return map[key] || key;
}

function mapProfileDepartmentToReportDept(code) {
    return normalizeReportDepartment(code);
}

var REPORTS_STATUS_META = {
    published: { label: 'Опубликован', className: 'badge badge-success' },
    draft: { label: 'Черновик', className: 'badge' },
    processing: { label: 'В обработке', className: 'badge badge-primary' }
};

var REPORT_METRIC_DEFS = {
    rawMaterial: { key: 'rawMaterial', label: 'Количество сырья', unit: 'м³', step: '0.1', min: '0' },
    timberHarvested: { key: 'timberHarvested', label: 'Заготовлено древесины', unit: 'м³', step: '0.1', min: '0' },
    saplingsPlanted: { key: 'saplingsPlanted', label: 'Посажено саженцев', unit: 'шт.', step: '1', min: '0' },
    reforestationArea: { key: 'reforestationArea', label: 'Площадь лесовосстановления', unit: 'га', step: '0.01', min: '0' },
    areaProcessed: { key: 'areaProcessed', label: 'Обработано лесной площади', unit: 'га', step: '0.01', min: '0' },
    fuelConsumption: { key: 'fuelConsumption', label: 'Расход топлива', unit: 'л', step: '1', min: '0' },
    equipmentHours: { key: 'equipmentHours', label: 'Часы работы техники', unit: 'ч', step: '0.5', min: '0' },
    tripsCount: { key: 'tripsCount', label: 'Число рейсов', unit: 'шт.', step: '1', min: '0' },
    waterSamples: { key: 'waterSamples', label: 'Отобрано проб воды', unit: 'шт.', step: '1', min: '0' },
    airQualityChecks: { key: 'airQualityChecks', label: 'Замеров качества воздуха', unit: 'шт.', step: '1', min: '0' },
    soilSamples: { key: 'soilSamples', label: 'Проб почвы', unit: 'шт.', step: '1', min: '0' },
    violationsFound: { key: 'violationsFound', label: 'Выявлено экологических нарушений', unit: 'шт.', step: '1', min: '0' },
    remediationArea: { key: 'remediationArea', label: 'Площадь рекультивации', unit: 'га', step: '0.01', min: '0' },
    wasteCollected: { key: 'wasteCollected', label: 'Собрано отходов', unit: 'т', step: '0.1', min: '0' },
    protectedSpecies: { key: 'protectedSpecies', label: 'Наблюдения редких видов', unit: 'шт.', step: '1', min: '0' },
    ecoEvents: { key: 'ecoEvents', label: 'Эко-мероприятия', unit: 'шт.', step: '1', min: '0' },
    documentsProcessed: { key: 'documentsProcessed', label: 'Обработано документов', unit: 'шт.', step: '1', min: '0' },
    staffRequests: { key: 'staffRequests', label: 'Кадровые заявки', unit: 'шт.', step: '1', min: '0' },
    budgetExecution: { key: 'budgetExecution', label: 'Исполнение бюджета', unit: '%', step: '0.1', min: '0' },
    meetingsHeld: { key: 'meetingsHeld', label: 'Проведено совещаний', unit: 'шт.', step: '1', min: '0' },
    correspondence: { key: 'correspondence', label: 'Корреспонденция (вх.+исх.)', unit: 'шт.', step: '1', min: '0' },
    payrollProcessed: { key: 'payrollProcessed', label: 'Начислено зарплат', unit: 'чел.', step: '1', min: '0' },
    inventoryItems: { key: 'inventoryItems', label: 'Инвентаризация имущества', unit: 'ед.', step: '1', min: '0' },
    equipmentInService: { key: 'equipmentInService', label: 'Техника в работе', unit: 'ед.', step: '1', min: '0' },
    equipmentRepairs: { key: 'equipmentRepairs', label: 'Ремонтов выполнено', unit: 'шт.', step: '1', min: '0' },
    maintenanceHours: { key: 'maintenanceHours', label: 'Часы ТО и ремонта', unit: 'ч', step: '0.5', min: '0' },
    breakdownsCount: { key: 'breakdownsCount', label: 'Поломок за период', unit: 'шт.', step: '1', min: '0' },
    sparePartsUsed: { key: 'sparePartsUsed', label: 'Запчастей использовано', unit: 'шт.', step: '1', min: '0' },
    fuelConsumedTech: { key: 'fuelConsumedTech', label: 'Расход ГСМ', unit: 'л', step: '1', min: '0' },
    safetyInspections: { key: 'safetyInspections', label: 'Проверок техники безопасности', unit: 'шт.', step: '1', min: '0' },
    equipmentIdleHours: { key: 'equipmentIdleHours', label: 'Простой техники', unit: 'ч', step: '0.5', min: '0' },
    totalTimberVolume: { key: 'totalTimberVolume', label: 'Заготовка по компании', unit: 'м³', step: '0.1', min: '0' },
    totalReforestation: { key: 'totalReforestation', label: 'Лесовосстановление (сводно)', unit: 'га', step: '0.01', min: '0' },
    totalPersonnel: { key: 'totalPersonnel', label: 'Численность персонала', unit: 'чел.', step: '1', min: '0' },
    totalFuel: { key: 'totalFuel', label: 'Расход ГСМ (сводно)', unit: 'л', step: '1', min: '0' },
    totalIncidents: { key: 'totalIncidents', label: 'Происшествия и инциденты', unit: 'шт.', step: '1', min: '0' },
    planCompletion: { key: 'planCompletion', label: 'Выполнение плана', unit: '%', step: '0.1', min: '0' }
};

var REPORT_DEPARTMENT_METRICS = {
    forest: [
        'rawMaterial', 'timberHarvested', 'saplingsPlanted', 'reforestationArea',
        'areaProcessed', 'fuelConsumption', 'equipmentHours', 'tripsCount'
    ],
    ecology: [
        'waterSamples', 'airQualityChecks', 'soilSamples', 'violationsFound',
        'remediationArea', 'wasteCollected', 'protectedSpecies', 'ecoEvents'
    ],
    admin: [
        'documentsProcessed', 'staffRequests', 'budgetExecution', 'meetingsHeld',
        'correspondence', 'payrollProcessed', 'inventoryItems'
    ],
    tech: [
        'equipmentInService', 'equipmentRepairs', 'maintenanceHours', 'breakdownsCount',
        'sparePartsUsed', 'fuelConsumedTech', 'safetyInspections', 'equipmentIdleHours'
    ],
    all: [
        'totalTimberVolume', 'totalReforestation', 'totalPersonnel',
        'totalFuel', 'totalIncidents', 'planCompletion'
    ]
};

function getReportMetricsForDepartment(dept) {
    var normalized = normalizeReportDepartment(dept);
    var keys = REPORT_DEPARTMENT_METRICS[normalized] || [];
    return keys.map(function (key) { return REPORT_METRIC_DEFS[key]; }).filter(Boolean);
}

function getReportMetricDef(key) {
    return REPORT_METRIC_DEFS[key] || null;
}

function getReportMetricsUnion(reports) {
    var seen = {};
    var list = [];
    (reports || []).forEach(function (report) {
        getReportMetricsForDepartment(report.department).forEach(function (metric) {
            if (seen[metric.key]) return;
            seen[metric.key] = true;
            list.push(metric);
        });
    });
    return list;
}

function renderDepartmentMetricsPlaceholder(dept) {
    if (!dept) {
        return '<p class="text-secondary text-small mb-0">Выберите отдел — появятся поля для ввода показателей именно этого отдела.</p>';
    }
    var label = REPORTS_DEPARTMENT_LABELS[normalizeReportDepartment(dept)] || dept;
    return '<p class="text-secondary text-small mb-0">Показатели отдела «' + escapeHtml(label) + '»:</p>';
}

var REPORT_PHOTO_MAX_COUNT = 5;
var REPORT_PHOTO_MAX_BYTES = 10 * 1024 * 1024;
var REPORT_PHOTO_ACCEPT = 'image/jpeg,image/png,image/webp';

function formatReportMonthLabel(monthStr) {
    if (!monthStr) return '';
    var parts = String(monthStr).split('-');
    if (parts.length < 2) return monthStr;
    var months = [
        'Январь', 'Февраль', 'Март', 'Апрель', 'Май', 'Июнь',
        'Июль', 'Август', 'Сентябрь', 'Октябрь', 'Ноябрь', 'Декабрь'
    ];
    var monthIndex = parseInt(parts[1], 10) - 1;
    if (monthIndex < 0 || monthIndex > 11) return monthStr;
    return months[monthIndex] + ' ' + parts[0];
}

function getCurrentMonthValue() {
    var now = new Date();
    var month = String(now.getMonth() + 1).padStart(2, '0');
    return now.getFullYear() + '-' + month;
}

function buildMonthlyMetricsHtml(prefix, values, department) {
    values = values || {};
    var metrics = getReportMetricsForDepartment(department);
    if (!metrics.length) return '';
    return metrics.map(function (metric) {
        var name = prefix + '_metric_' + metric.key;
        var val = values[metric.key] != null ? values[metric.key] : '';
        return (
            '<div class="reports-metric-cell">' +
                '<label for="' + escapeHtml(name) + '">' + escapeHtml(metric.label) + '</label>' +
                '<input type="number" class="form-input" id="' + escapeHtml(name) + '" name="' + escapeHtml(name) + '"' +
                    ' min="' + metric.min + '" step="' + metric.step + '" inputmode="decimal"' +
                    ' placeholder="0" value="' + escapeHtml(val === '' ? '' : String(val)) + '">' +
                '<div class="reports-metric-unit">' + escapeHtml(metric.unit) + '</div>' +
            '</div>'
        );
    }).join('');
}

function renderDepartmentMetricsGrid(gridEl, prefix, department, values) {
    if (!gridEl) return;
    var header = renderDepartmentMetricsPlaceholder(department);
    var fields = buildMonthlyMetricsHtml(prefix, values, department);
    gridEl.innerHTML = header + (fields ? '<div class="reports-metrics-grid mt-sm">' + fields + '</div>' : '');
}

function collectReportMetrics(root, prefix, department) {
    var metrics = {};
    if (!root) return metrics;
    getReportMetricsForDepartment(department).forEach(function (metric) {
        var el = root.querySelector('[name="' + prefix + '_metric_' + metric.key + '"]');
        if (!el) return;
        var raw = String(el.value || '').trim();
        if (raw === '') return;
        var num = Number(raw);
        if (!isNaN(num)) metrics[metric.key] = num;
    });
    return metrics;
}

function formatReportMetricValue(key, value) {
    var metric = getReportMetricDef(key);
    if (value == null || value === '') return '—';
    return String(value) + (metric && metric.unit ? ' ' + metric.unit : '');
}

function formatReportMetricsInline(metrics, department) {
    if (!metrics || typeof metrics !== 'object') return '';
    var allowed = department
        ? getReportMetricsForDepartment(department).map(function (d) { return d.key; })
        : null;
    return Object.keys(metrics).filter(function (key) {
        if (metrics[key] == null || metrics[key] === '') return false;
        return !allowed || allowed.indexOf(key) >= 0;
    }).map(function (key) {
        var metric = getReportMetricDef(key);
        var label = metric ? metric.label : key;
        return label + ': ' + formatReportMetricValue(key, metrics[key]);
    }).join(' • ');
}

function formatReportPhotosLabel(photos) {
    var count = Array.isArray(photos) ? photos.length : 0;
    if (!count) return '';
    return count + ' ' + (count === 1 ? 'фото' : (count >= 2 && count <= 4 ? 'фото' : 'фото'));
}

function renderReportPhotosGallery(photos, options) {
    options = options || {};
    if (!photos || !photos.length) return '';
    var thumbs = photos.map(function (photo, index) {
        var url = photo.url || photo.file_url || '';
        if (!url) return '';
        var name = photo.name || photo.file_name || ('Фото ' + (index + 1));
        return (
            '<a href="' + escapeHtml(url) + '" target="_blank" rel="noopener noreferrer" class="reports-photo-gallery-item" title="' + escapeHtml(name) + '">' +
                '<img src="' + escapeHtml(url) + '" alt="' + escapeHtml(name) + '" loading="lazy">' +
            '</a>'
        );
    }).filter(Boolean).join('');
    if (!thumbs) return '';
    var title = options.title ? '<h4 class="mb-sm">' + escapeHtml(options.title) + '</h4>' : '';
    return '<div class="reports-photo-gallery-block mb-md">' + title +
        '<div class="reports-photo-gallery">' + thumbs + '</div></div>';
}

function renderReportPhotosSection(reports) {
    var blocks = (reports || []).map(function (report) {
        if (!report.photos || !report.photos.length) return '';
        var title = (report.reportMonth ? formatReportMonthLabel(report.reportMonth) : report.periodLabel) +
            ' • ' + report.departmentLabel;
        return renderReportPhotosGallery(report.photos, { title: title });
    }).filter(Boolean).join('');
    return blocks;
}

function createReportPhotoPicker(inputEl, previewEl) {
    var state = { files: [] };

    function renderPreview() {
        if (!previewEl) return;
        if (!state.files.length) {
            previewEl.innerHTML = '';
            previewEl.hidden = true;
            return;
        }
        previewEl.hidden = false;
        previewEl.innerHTML = state.files.map(function (file, index) {
            var url = URL.createObjectURL(file);
            return (
                '<div class="reports-photo-thumb" data-index="' + index + '">' +
                    '<img src="' + url + '" alt="' + escapeHtml(file.name) + '">' +
                    '<button type="button" class="reports-photo-remove" data-index="' + index + '" aria-label="Удалить фото">&times;</button>' +
                    '<span class="reports-photo-name">' + escapeHtml(file.name) + '</span>' +
                '</div>'
            );
        }).join('');
    }

    function addFiles(fileList) {
        var incoming = Array.from(fileList || []);
        incoming.forEach(function (file) {
            if (state.files.length >= REPORT_PHOTO_MAX_COUNT) return;
            var mime = file.type || '';
            if (REPORT_PHOTO_ACCEPT.indexOf(mime) < 0 && !/\.(jpe?g|png|webp)$/i.test(file.name || '')) {
                if (typeof showNotification === 'function') {
                    showNotification('«' + file.name + '»: только JPG, PNG или WebP', 'error');
                }
                return;
            }
            if (file.size > REPORT_PHOTO_MAX_BYTES) {
                if (typeof showNotification === 'function') {
                    showNotification('«' + file.name + '» больше 10 МБ', 'error');
                }
                return;
            }
            state.files.push(file);
        });
        renderPreview();
        if (inputEl) inputEl.value = '';
    }

    if (inputEl) {
        inputEl.addEventListener('change', function () {
            addFiles(inputEl.files);
        });
    }
    if (previewEl) {
        previewEl.addEventListener('click', function (e) {
            var btn = e.target.closest('.reports-photo-remove');
            if (!btn) return;
            var index = parseInt(btn.getAttribute('data-index'), 10);
            if (isNaN(index)) return;
            state.files.splice(index, 1);
            renderPreview();
        });
    }

    return {
        getFiles: function () { return state.files.slice(); },
        clear: function () {
            state.files = [];
            renderPreview();
            if (inputEl) inputEl.value = '';
        }
    };
}

function renderReportMetricsSummaryTable(reports) {
    var withMetrics = (reports || []).filter(function (r) {
        return (r.metrics && Object.keys(r.metrics).length) || (r.photos && r.photos.length);
    });
    if (!withMetrics.length) {
        return '<div class="card card-compact reports-metrics-summary mb-lg">' +
            '<p class="text-secondary text-small mb-0">Показатели за месяц ещё не внесены. Заполните форму «Показатели за месяц» на этой странице.</p>' +
        '</div>';
    }
    var metricColumns = getReportMetricsUnion(withMetrics);
    var head = ['Месяц', 'Отдел'].concat(metricColumns.map(function (m) { return m.label; }), ['Фото']).join('</th><th>');
    var body = withMetrics.map(function (report) {
        var cells = [
            escapeHtml(report.reportMonth ? formatReportMonthLabel(report.reportMonth) : report.periodLabel),
            escapeHtml(report.departmentLabel)
        ].concat(metricColumns.map(function (metric) {
            return escapeHtml(formatReportMetricValue(metric.key, report.metrics[metric.key]));
        }), [
            escapeHtml(formatReportPhotosLabel(report.photos) || '—')
        ]);
        return '<tr><td>' + cells.join('</td><td>') + '</td></tr>';
    }).join('');
    return (
        '<div class="reports-metrics-summary mb-lg">' +
            '<h4 class="mb-md">Сводка показателей</h4>' +
            '<div class="reports-detail-table-wrap">' +
                '<table class="reports-table"><thead><tr><th>' + head + '</th></tr></thead><tbody>' + body + '</tbody></table>' +
            '</div>' +
        '</div>'
    );
}

function normalizeReportsSearchText(str) {
    return String(str || '').toLowerCase().replace(/ё/g, 'е').trim();
}

function formatReportDateLabel(dateStr) {
    if (!dateStr) return '—';
    var d = new Date(dateStr);
    if (isNaN(d.getTime())) return dateStr;
    return d.toLocaleDateString('ru-RU', { day: '2-digit', month: '2-digit', year: 'numeric' });
}

function getTaskChartAveragePercent() {
    try {
        var raw = localStorage.getItem('taskCompletionChartData');
        if (!raw) return 0;
        var data = JSON.parse(raw);
        if (!data || !data.values || !data.values.length) return 0;
        var sum = data.values.reduce(function (a, b) { return a + (Number(b) || 0); }, 0);
        return Math.round(sum / data.values.length);
    } catch (e) { return 0; }
}

function getAnalyticalChartAveragePercent() {
    try {
        var raw = localStorage.getItem('analyticalChartData');
        if (!raw) return 0;
        var data = JSON.parse(raw);
        if (!data || !data.values || !data.values.length) return 0;
        var sum = data.values.reduce(function (a, b) { return a + (Number(b) || 0); }, 0);
        return Math.round(sum / data.values.length);
    } catch (e) { return 0; }
}

function downloadReportsCsv(reports, filename) {
    var metricColumns = getReportMetricsUnion(reports);
    var metricHeaders = metricColumns.map(function (m) { return m.label + ' (' + m.unit + ')'; });
    var rows = [['Название', 'Тип', 'Период', 'Месяц', 'Отдел', 'Дата', 'Статус'].concat(metricHeaders, ['Фото', 'Комментарий'])];
    (reports || []).forEach(function (r) {
        var metricCells = metricColumns.map(function (m) {
            return r.metrics && r.metrics[m.key] != null ? r.metrics[m.key] : '';
        });
        rows.push([
            r.title,
            r.typeLabel,
            r.periodLabel,
            r.reportMonth ? formatReportMonthLabel(r.reportMonth) : '',
            r.departmentLabel,
            formatReportDateLabel(r.created_at),
            (REPORTS_STATUS_META[r.status] || REPORTS_STATUS_META.published).label
        ].concat(metricCells, [formatReportPhotosLabel(r.photos), r.reportNote || '']));
    });
    var csv = rows.map(function (row) {
        return row.map(function (cell) {
            return '"' + String(cell == null ? '' : cell).replace(/"/g, '""') + '"';
        }).join(',');
    }).join('\n');
    var blob = new Blob(['\ufeff' + csv], { type: 'text/csv;charset=utf-8' });
    var url = URL.createObjectURL(blob);
    var a = document.createElement('a');
    a.href = url;
    a.download = filename || 'reports.csv';
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
}

function initReportsPage() {
    const createReportBtn = document.getElementById('createReportBtn');
    const createReportModal = document.getElementById('createReportModal');
    const createReportModalClose = document.getElementById('createReportModalClose');
    const createReportCancel = document.getElementById('createReportCancel');
    const createReportForm = document.getElementById('createReportForm');
    const reportsLoadingOverlay = document.getElementById('reportsLoadingOverlay');
    const reportsDetailView = document.getElementById('reportsDetailView');
    const reportsDetailClose = document.getElementById('reportsDetailClose');
    const reportsDetailTitle = document.getElementById('reportsDetailTitle');
    const reportsDetailContent = document.getElementById('reportsDetailContent');
    const reportsEmptyState = document.getElementById('reportsEmptyState');
    const reportsSearch = document.getElementById('reportsSearch');
    const reportsSearchClear = document.getElementById('reportsSearchClear');
    const reportsSort = document.getElementById('reportsSort');
    const reportsCardsGrid = document.getElementById('reportsCardsGrid');
    const reportsListContainer = document.getElementById('reportsListContainer');
    const reportsListCount = document.getElementById('reportsListCount');
    const reportsPeriodFilter = document.getElementById('reportsPeriodFilter');
    const reportsDepartmentFilter = document.getElementById('reportsDepartmentFilter');
    const reportsTypeFilter = document.getElementById('reportsTypeFilter');
    const reportsStatusFilter = document.getElementById('reportsStatusFilter');
    const reportsApplyFiltersBtn = document.getElementById('reportsApplyFiltersBtn');
    const reportsResetFiltersBtn = document.getElementById('reportsResetFiltersBtn');
    const monthlyMetricsForm = document.getElementById('monthlyMetricsForm');
    const monthlyMetricsGrid = document.getElementById('monthlyMetricsGrid');
    const modalMetricsGrid = document.getElementById('modalMetricsGrid');
    const monthlyReportMonth = document.getElementById('monthlyReportMonth');
    const reportPeriod = document.getElementById('reportPeriod');
    const reportDataType = document.getElementById('reportDataType');
    const reportMonthYear = document.getElementById('reportMonthYear');
    const reportMonthYearGroup = document.getElementById('reportMonthYearGroup');
    const reportMetricsSection = document.getElementById('reportMetricsSection');
    const monthlyReportDepartment = document.getElementById('monthlyReportDepartment');
    const monthlyDepartmentContext = document.getElementById('monthlyDepartmentContext');
    const monthlyExistingDataHint = document.getElementById('monthlyExistingDataHint');
    const reportDepartment = document.getElementById('reportDepartment');

    if (!createReportBtn || !createReportModal) return;

    if (monthlyMetricsGrid) {
        renderDepartmentMetricsGrid(monthlyMetricsGrid, 'monthly', '', {});
    }
    if (modalMetricsGrid) {
        renderDepartmentMetricsGrid(modalMetricsGrid, 'modal', '', {});
    }
    if (monthlyReportMonth && !monthlyReportMonth.value) {
        monthlyReportMonth.value = getCurrentMonthValue();
    }
    if (reportMonthYear && !reportMonthYear.value) {
        reportMonthYear.value = getCurrentMonthValue();
    }

    function renderModalMetricsGrid(values) {
        if (!modalMetricsGrid) return;
        var dept = reportDepartment ? reportDepartment.value : '';
        renderDepartmentMetricsGrid(modalMetricsGrid, 'modal', dept, values || {});
    }

    function syncReportModalMetricsVisibility() {
        var period = reportPeriod ? reportPeriod.value : '';
        var dataType = reportDataType ? reportDataType.value : '';
        var showMonthFields = period === 'month' || dataType === 'operational';
        var showMetrics = period === 'month' || dataType === 'operational';
        if (reportMonthYearGroup) reportMonthYearGroup.style.display = showMonthFields ? '' : 'none';
        if (reportMetricsSection) reportMetricsSection.style.display = showMetrics ? '' : 'none';
        if (showMonthFields && reportMonthYear && !reportMonthYear.value) {
            reportMonthYear.value = getCurrentMonthValue();
        }
        if (showMetrics) renderModalMetricsGrid({});
    }

    function submitReportWithPayload(baseData, options) {
        options = options || {};
        var photoFiles = options.photoFiles || [];
        var emailPromise = (typeof LeshozDB !== 'undefined' && LeshozDB.getCurrentEmail)
            ? LeshozDB.getCurrentEmail()
            : Promise.resolve(userEmail);
        return emailPromise.then(function (email) {
            userEmail = email || userEmail;
            baseData.email = userEmail;
            baseData.password = getStoredPasswordForEmail(userEmail);
            if (options.showLoading !== false) showReportsLoading(true);
            var uploadPromise = (photoFiles.length && typeof LeshozDB !== 'undefined' && LeshozDB.uploadReportPhotos)
                ? LeshozDB.uploadReportPhotos(photoFiles, {
                    email: userEmail,
                    password: baseData.password
                })
                : Promise.resolve([]);
            return uploadPromise.then(function (photos) {
                if (photos && photos.length) baseData.photos = photos;
                return submitFormToAPI(baseData, 'report');
            });
        }).then(function (result) {
            if (options.showLoading !== false) showReportsLoading(false);
            return result;
        }).catch(function (err) {
            if (options.showLoading !== false) showReportsLoading(false);
            throw err;
        });
    }

    var monthlyPhotoPicker = createReportPhotoPicker(
        document.getElementById('monthlyReportPhotos'),
        document.getElementById('monthlyPhotoPreview')
    );
    var modalPhotoPicker = createReportPhotoPicker(
        document.getElementById('modalReportPhotos'),
        document.getElementById('modalPhotoPreview')
    );

    var allReports = [];
    var userEmail = '';
    var state = {
        search: '',
        sort: 'date-desc',
        period: '',
        department: '',
        type: '',
        status: '',
        detailCategory: ''
    };

    function reportMatchesDepartment(report, filterDept) {
        if (!filterDept) return true;
        if (filterDept === 'all') return normalizeReportDepartment(report.department) === 'all';
        return normalizeReportDepartment(report.department) === filterDept;
    }

    function syncDepartmentSelection(dept, options) {
        options = options || {};
        state.department = dept || '';
        if (reportsDepartmentFilter && reportsDepartmentFilter.value !== state.department) {
            reportsDepartmentFilter.value = state.department;
        }
        if (monthlyReportDepartment && monthlyReportDepartment.value !== state.department) {
            monthlyReportDepartment.value = state.department;
        }
        if (reportDepartment && state.department && reportDepartment.value !== state.department) {
            reportDepartment.value = state.department;
        }
        updateMonthlyDepartmentContext();
        updateMonthlyFormFromExisting();
        filterAndSortCards();
        renderReportsList();
        refreshOpenDetailIfNeeded();
        if (!options.silent && typeof showNotification === 'function' && state.department) {
            showNotification('Показаны данные отдела: ' + (REPORTS_DEPARTMENT_LABELS[state.department] || state.department), 'info');
        }
    }

    function updateMonthlyDepartmentContext() {
        if (!monthlyDepartmentContext) return;
        if (state.department) {
            var count = getFilteredReports().length;
            monthlyDepartmentContext.textContent =
                'Отдел: ' + (REPORTS_DEPARTMENT_LABELS[state.department] || state.department) +
                ' — на странице ' + count + ' ' + (count === 1 ? 'отчёт' : (count >= 2 && count <= 4 ? 'отчёта' : 'отчётов'));
        } else {
            monthlyDepartmentContext.textContent = 'Выберите отдел — на странице останутся только его данные';
        }
    }

    function findMonthlyReportEntry(dept, month) {
        if (!dept || !month) return null;
        var normalized = normalizeReportDepartment(dept);
        var matches = allReports.filter(function (report) {
            return report.reportMonth === month &&
                normalizeReportDepartment(report.department) === normalized &&
                report.category === 'operational';
        });
        matches.sort(function (a, b) {
            return String(b.created_at || '').localeCompare(String(a.created_at || ''));
        });
        return matches[0] || null;
    }

    function updateMonthlyFormFromExisting() {
        if (!monthlyMetricsGrid) return;
        var dept = monthlyReportDepartment ? monthlyReportDepartment.value : state.department;
        var month = monthlyReportMonth ? monthlyReportMonth.value : '';
        var noteEl = document.getElementById('monthlyReportNote');

        if (!dept) {
            renderDepartmentMetricsGrid(monthlyMetricsGrid, 'monthly', '', {});
            if (monthlyExistingDataHint) monthlyExistingDataHint.hidden = true;
            return;
        }

        var existing = month ? findMonthlyReportEntry(dept, month) : null;
        renderDepartmentMetricsGrid(monthlyMetricsGrid, 'monthly', dept, existing ? (existing.metrics || {}) : {});

        if (!month) {
            if (monthlyExistingDataHint) monthlyExistingDataHint.hidden = true;
            if (monthlyPhotoPicker) monthlyPhotoPicker.clear();
            return;
        }

        if (existing) {
            if (noteEl) noteEl.value = existing.reportNote || '';
            if (monthlyExistingDataHint) {
                monthlyExistingDataHint.hidden = false;
                monthlyExistingDataHint.className = 'text-caption text-secondary mb-0 mt-xs';
                monthlyExistingDataHint.textContent =
                    'Загружены сохранённые данные за ' + formatReportMonthLabel(month) +
                    ' (' + formatReportDateLabel(existing.created_at) + '). Измените значения и сохраните — будет создан новый отчёт.';
            }
        } else {
            if (noteEl) noteEl.value = '';
            if (monthlyExistingDataHint) {
                monthlyExistingDataHint.hidden = false;
                monthlyExistingDataHint.className = 'text-caption text-secondary mb-0 mt-xs';
                monthlyExistingDataHint.textContent =
                    'Для отдела «' + (REPORTS_DEPARTMENT_LABELS[dept] || dept) + '» за ' +
                    formatReportMonthLabel(month) + ' данных пока нет — заполните форму ниже.';
            }
        }
        if (monthlyPhotoPicker) monthlyPhotoPicker.clear();
    }

    function refreshOpenDetailIfNeeded() {
        if (!reportsDetailView || reportsDetailView.style.display === 'none' || !state.detailCategory) return;
        renderDetailContent(state.detailCategory);
    }

    function syncReportsSearchClear() {
        if (!reportsSearchClear || !reportsSearch) return;
        reportsSearchClear.hidden = !reportsSearch.value.trim();
    }

    function applyReportsSearch(value) {
        state.search = value || '';
        if (reportsSearch && reportsSearch.value !== state.search) reportsSearch.value = state.search;
        syncReportsSearchClear();
        filterAndSortCards();
        renderReportsList();
    }

    function reportMatchesSearch(report, query) {
        var q = normalizeReportsSearchText(query);
        if (!q) return true;
        var hay = normalizeReportsSearchText([
            report.title, report.typeLabel, report.periodLabel,
            report.departmentLabel, report.description, report.category,
            formatReportMetricsInline(report.metrics, report.department), report.reportNote,
            formatReportPhotosLabel(report.photos)
        ].join(' '));
        return q.split(/\s+/).filter(Boolean).every(function (word) {
            return hay.indexOf(word) >= 0;
        });
    }

    function getFilteredReports() {
        var list = allReports.filter(function (report) {
            if (state.period && report.period !== state.period) return false;
            if (!reportMatchesDepartment(report, state.department)) return false;
            if (state.type && report.category !== state.type) return false;
            if (state.status && report.status !== state.status) return false;
            return reportMatchesSearch(report, state.search);
        });
        list.sort(function (a, b) {
            if (state.sort === 'importance') {
                return (b.importance || 0) - (a.importance || 0);
            }
            if (state.sort === 'date-asc') {
                return String(a.created_at || '').localeCompare(String(b.created_at || ''));
            }
            return String(b.created_at || '').localeCompare(String(a.created_at || ''));
        });
        return list;
    }

    function getReportsByCategory(category) {
        return getFilteredReports().filter(function (r) { return r.category === category; });
    }

    function updateReportsKpi() {
        var reports = getFilteredReports();
        var plan = getTaskChartAveragePercent() || 0;
        var activity = reports.length ? Math.min(100, reports.length * 12) : 0;
        var efficiency = getAnalyticalChartAveragePercent() || plan;
        var elPlan = document.getElementById('reportsKpiPlan');
        var elAct = document.getElementById('reportsKpiActivity');
        var elEff = document.getElementById('reportsKpiEfficiency');
        var barPlan = document.getElementById('reportsKpiPlanBar');
        var barAct = document.getElementById('reportsKpiActivityBar');
        var barEff = document.getElementById('reportsKpiEfficiencyBar');
        if (elPlan) elPlan.textContent = plan + '%';
        if (elAct) elAct.textContent = activity + '%';
        if (elEff) elEff.textContent = efficiency + '%';
        if (barPlan) barPlan.style.width = plan + '%';
        if (barAct) barAct.style.width = activity + '%';
        if (barEff) barEff.style.width = efficiency + '%';
    }

    function renderReportsList() {
        if (!reportsListContainer) return;
        var reports = getFilteredReports();
        if (reportsListCount) {
            reportsListCount.textContent = reports.length + ' ' + (reports.length === 1 ? 'отчёт' : (reports.length >= 2 && reports.length <= 4 ? 'отчёта' : 'отчётов'));
        }
        updateReportsKpi();

        if (!reports.length) {
            var emptyText = state.search.trim()
                ? 'По запросу «' + escapeHtml(state.search.trim()) + '» отчёты не найдены.'
                : (state.department
                    ? 'Для отдела «' + escapeHtml(REPORTS_DEPARTMENT_LABELS[state.department] || state.department) + '» отчётов не найдено.'
                    : 'Отчётов пока нет. Нажмите «Сформировать отчет», чтобы создать первый.');
            reportsListContainer.innerHTML =
                '<div class="card reports-empty-state"><p class="text-secondary">' + emptyText + '</p></div>';
            updateMonthlyDepartmentContext();
            return;
        }

        reportsListContainer.innerHTML = reports.map(function (report) {
            var statusMeta = REPORTS_STATUS_META[report.status] || REPORTS_STATUS_META.published;
            var summary = formatReportMetricsInline(report.metrics, report.department) ||
                report.description ||
                ('Отчёт за период: ' + report.periodLabel + '. Отдел: ' + report.departmentLabel);
            var photosHtml = renderReportPhotosGallery(report.photos);
            return (
                '<div class="card mb-md reports-list-item" data-report-id="' + escapeHtml(report.id) + '">' +
                    '<div class="flex flex-between mb-sm flex-wrap gap-sm">' +
                        '<div>' +
                            '<h4>' + escapeHtml(report.title) + '</h4>' +
                            '<p class="text-caption">' + escapeHtml(report.typeLabel) + ' • ' + escapeHtml(formatReportDateLabel(report.created_at)) +
                                (report.photos && report.photos.length ? ' • 📷 ' + report.photos.length : '') +
                            '</p>' +
                        '</div>' +
                        '<span class="' + statusMeta.className + '">' + statusMeta.label + '</span>' +
                    '</div>' +
                    '<p class="text-secondary mb-md text-small">' + escapeHtml(summary) + '</p>' +
                    photosHtml +
                    '<div class="flex gap-sm flex-wrap">' +
                        '<button type="button" class="btn btn-primary btn-small reports-open-btn" data-id="' + escapeHtml(report.id) + '">Открыть</button>' +
                        '<button type="button" class="btn btn-secondary btn-small reports-export-btn" data-id="' + escapeHtml(report.id) + '" data-format="csv">Экспорт CSV</button>' +
                        '<button type="button" class="btn btn-ghost btn-small reports-email-btn" data-id="' + escapeHtml(report.id) + '">На почту</button>' +
                    '</div>' +
                '</div>'
            );
        }).join('');
        updateMonthlyDepartmentContext();
    }

    function findReportById(id) {
        return allReports.find(function (r) { return r.id === id; });
    }

    function renderDetailTableReports(reports, columns) {
        if (!reports.length) {
            return '<p class="text-secondary">Нет отчётов в этой категории за выбранные фильтры.</p>';
        }
        var head = columns.map(function (c) { return '<th>' + c.label + '</th>'; }).join('');
        var body = reports.map(function (r) {
            var cells = columns.map(function (c) {
                var val = typeof c.value === 'function' ? c.value(r) : r[c.value];
                return '<td>' + val + '</td>';
            }).join('');
            return '<tr>' + cells + '</tr>';
        }).join('');
        return '<div class="reports-detail-table-wrap"><table class="reports-table"><thead><tr>' + head + '</tr></thead><tbody>' + body + '</tbody></table></div>';
    }

    function renderDetailContent(category) {
        const container = reportsDetailContent;
        if (!container) return;
        var categoryReports = getReportsByCategory(category);
        if (category === 'analytical') {
            container.innerHTML = '<div class="analytical-chart-block" id="analyticalChartBlock">' +
                '<div class="analytical-chart-toolbar flex gap-sm flex-wrap mb-lg">' +
                '<button type="button" class="btn btn-primary btn-small" id="analyticalAddRow">Добавить показатель</button>' +
                '<button type="button" class="btn btn-secondary btn-small" id="analyticalBuildChart">Построить график</button>' +
                '<button type="button" class="btn btn-ghost btn-small" id="analyticalResetData">Сбросить данные</button>' +
                '</div>' +
                '<div class="analytical-chart-form card card-compact mb-lg">' +
                '<p class="text-secondary text-small mb-md">Введите названия показателей и значения (0–100) для построения графика:</p>' +
                '<div class="analytical-chart-rows" id="analyticalChartRows"></div>' +
                '</div>' +
                '<div class="analytical-chart-canvas-wrap" id="analyticalChartCanvasWrap"></div>' +
                '</div>' +
                renderDetailTableReports(categoryReports, [
                    { label: 'Название', value: function (r) { return escapeHtml(r.title); } },
                    { label: 'Период', value: function (r) { return escapeHtml(r.periodLabel); } },
                    { label: 'Дата', value: function (r) { return escapeHtml(formatReportDateLabel(r.created_at)); } },
                    { label: 'Статус', value: function (r) {
                        var meta = REPORTS_STATUS_META[r.status] || REPORTS_STATUS_META.published;
                        return '<span class="' + meta.className + '">' + meta.label + '</span>';
                    } }
                ]) + renderReportPhotosSection(categoryReports);
            initAnalyticalChartBlock(container);
            return;
        }
        if (category === 'financial') {
            container.innerHTML = renderDetailTableReports(categoryReports, [
                { label: 'Отчёт', value: function (r) { return escapeHtml(r.title); } },
                { label: 'Период', value: function (r) { return escapeHtml(r.periodLabel); } },
                { label: 'Отдел', value: function (r) { return escapeHtml(r.departmentLabel); } },
                { label: 'Дата', value: function (r) { return escapeHtml(formatReportDateLabel(r.created_at)); } }
            ]) + renderReportPhotosSection(categoryReports);
            return;
        }
        container.innerHTML = renderReportMetricsSummaryTable(categoryReports) +
            renderReportPhotosSection(categoryReports) +
            renderDetailTableReports(categoryReports, [
            { label: 'Месяц', value: function (r) {
                return escapeHtml(r.reportMonth ? formatReportMonthLabel(r.reportMonth) : r.periodLabel);
            } },
            { label: 'Дата', value: function (r) { return escapeHtml(formatReportDateLabel(r.created_at)); } },
            { label: 'Отчёт', value: function (r) { return escapeHtml(r.title); } },
            { label: 'Отдел', value: function (r) { return escapeHtml(r.departmentLabel); } },
            { label: 'Показатели', value: function (r) {
                return escapeHtml(formatReportMetricsInline(r.metrics, r.department) || '—');
            } },
            { label: 'Фото', value: function (r) {
                if (!r.photos || !r.photos.length) return '—';
                return renderReportPhotosGallery(r.photos);
            } },
            { label: 'Статус', value: function (r) {
                var meta = REPORTS_STATUS_META[r.status] || REPORTS_STATUS_META.published;
                return '<span class="' + meta.className + '">' + meta.label + '</span>';
            } }
        ]);
    }

    function openReportDetail(category) {
        if (!reportsDetailView || !reportsDetailTitle || !reportsDetailContent) return;
        state.detailCategory = category;
        reportsDetailTitle.textContent = REPORTS_CATEGORY_TITLES[category] || 'Отчеты';
        if (state.department) {
            reportsDetailTitle.textContent += ' — ' + (REPORTS_DEPARTMENT_LABELS[state.department] || state.department);
        }
        renderDetailContent(category);
        reportsDetailView.style.display = 'block';
        reportsDetailView.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }

    function closeReportDetail() {
        if (reportsDetailView) reportsDetailView.style.display = 'none';
        state.detailCategory = '';
    }

    function openReportFromList(report) {
        if (!report) return;
        state.type = report.category;
        if (reportsTypeFilter) reportsTypeFilter.value = report.category;
        openReportDetail(report.category);
    }

    function loadReports() {
        if (typeof LeshozDB === 'undefined' || !LeshozDB.isEnabled()) {
            allReports = [];
            if (reportsListContainer) {
                reportsListContainer.innerHTML = '<p class="text-secondary text-small">Supabase не настроен.</p>';
            }
            return Promise.resolve();
        }
        return Promise.all([
            LeshozDB.fetchReports(),
            LeshozDB.getCurrentEmail()
        ]).then(function (results) {
            allReports = results[0] || [];
            userEmail = results[1] || '';
            renderReportsList();
            filterAndSortCards();
            updateMonthlyFormFromExisting();
        }).catch(function (err) {
            if (reportsListContainer) {
                reportsListContainer.innerHTML = '<p class="text-secondary text-small">Ошибка загрузки: ' + escapeHtml((err && err.message) || 'повторите попытку') + '</p>';
            }
        });
    }

    function openCreateReportModal() {
        syncReportModalMetricsVisibility();
        if (createReportModal) {
            createReportModal.style.display = 'flex';
            createReportModal.setAttribute('aria-hidden', 'false');
            document.body.style.overflow = 'hidden';
            document.addEventListener('keydown', handleCreateReportEscape);
        }
    }

    function closeCreateReportModal() {
        if (createReportModal) {
            createReportModal.style.display = 'none';
            createReportModal.setAttribute('aria-hidden', 'true');
            document.body.style.overflow = '';
            document.removeEventListener('keydown', handleCreateReportEscape);
        }
    }

    function handleCreateReportEscape(e) {
        if (e.key === 'Escape') closeCreateReportModal();
    }

    function showReportsLoading(show) {
        if (!reportsLoadingOverlay) return;
        reportsLoadingOverlay.style.display = show ? 'flex' : 'none';
        reportsLoadingOverlay.setAttribute('aria-busy', show ? 'true' : 'false');
    }

    function getCardTitle(card) {
        return (card.getAttribute('data-title') || (card.querySelector('h4') && card.querySelector('h4').textContent) || '').toLowerCase();
    }

    function getCardDescription(card) {
        const p = card.querySelector('.text-secondary');
        return (p ? p.textContent : '').toLowerCase();
    }

    function filterAndSortCards() {
        if (!reportsCardsGrid) return;
        const query = normalizeReportsSearchText(state.search);
        const sort = reportsSort && reportsSort.value ? reportsSort.value : state.sort;
        const cards = Array.from(reportsCardsGrid.querySelectorAll('.reports-card'));
        let visible = cards.filter(function (card) {
            if (!query) return true;
            var hay = normalizeReportsSearchText(getCardTitle(card) + ' ' + getCardDescription(card));
            return query.split(/\s+/).filter(Boolean).every(function (word) {
                return hay.indexOf(word) >= 0;
            });
        });
        if (sort === 'importance') {
            visible.sort(function (a, b) {
                var ca = a.getAttribute('data-category') || '';
                var cb = b.getAttribute('data-category') || '';
                var ia = ca === 'financial' ? 3 : (ca === 'analytical' ? 2 : 1);
                var ib = cb === 'financial' ? 3 : (cb === 'analytical' ? 2 : 1);
                return ib - ia;
            });
        } else if (sort === 'date-asc') {
            visible.reverse();
        }
        cards.forEach(function (card) {
            card.style.display = visible.indexOf(card) >= 0 ? '' : 'none';
            card.classList.toggle('reports-card--active', state.type && card.getAttribute('data-category') === state.type);
        });
        if (reportsEmptyState) {
            reportsEmptyState.style.display = visible.length === 0 ? 'block' : 'none';
        }
        visible.forEach(function (card) { reportsCardsGrid.appendChild(card); });
    }

    function applySidebarFilters() {
        state.period = reportsPeriodFilter ? reportsPeriodFilter.value : '';
        state.department = reportsDepartmentFilter ? reportsDepartmentFilter.value : '';
        state.type = reportsTypeFilter ? reportsTypeFilter.value : '';
        state.status = reportsStatusFilter ? reportsStatusFilter.value : '';
        if (monthlyReportDepartment) monthlyReportDepartment.value = state.department;
        updateMonthlyDepartmentContext();
        updateMonthlyFormFromExisting();
        filterAndSortCards();
        renderReportsList();
        refreshOpenDetailIfNeeded();
        if (typeof showNotification === 'function') {
            showNotification('Фильтры применены', 'success');
        }
    }

    function resetSidebarFilters() {
        state.period = state.type = state.status = state.department = '';
        if (reportsPeriodFilter) reportsPeriodFilter.value = '';
        if (reportsDepartmentFilter) reportsDepartmentFilter.value = '';
        if (reportsTypeFilter) reportsTypeFilter.value = '';
        if (reportsStatusFilter) reportsStatusFilter.value = '';
        if (monthlyReportDepartment) monthlyReportDepartment.value = '';
        if (monthlyExistingDataHint) monthlyExistingDataHint.hidden = true;
        updateMonthlyDepartmentContext();
        updateMonthlyFormFromExisting();
        filterAndSortCards();
        renderReportsList();
        refreshOpenDetailIfNeeded();
    }

    // ——— События ———
    createReportBtn.addEventListener('click', openCreateReportModal);
    if (createReportModalClose) createReportModalClose.addEventListener('click', closeCreateReportModal);
    if (createReportCancel) createReportCancel.addEventListener('click', closeCreateReportModal);
    createReportModal.addEventListener('click', function (e) {
        if (e.target === createReportModal) closeCreateReportModal();
    });

    if (createReportForm) {
        createReportForm.addEventListener('submit', function (e) {
            e.preventDefault();
            var formData = collectFormData(createReportForm);
            var metrics = collectReportMetrics(createReportForm, 'modal', formData.reportDepartment);
            if (Object.keys(metrics).length) formData.metrics = metrics;
            if (formData.reportMonthYear) formData.reportMonth = formData.reportMonthYear;
            var modalPhotos = modalPhotoPicker ? modalPhotoPicker.getFiles() : [];
            closeCreateReportModal();
            submitReportWithPayload(formData, { photoFiles: modalPhotos }).then(function (result) {
                if (result.ok) {
                    if (modalPhotoPicker) modalPhotoPicker.clear();
                    if (typeof showNotification === 'function') {
                        showNotification('Отчёт сформирован и добавлен в список', 'success');
                    }
                    state.type = formData.reportDataType || '';
                    if (reportsTypeFilter) reportsTypeFilter.value = state.type;
                    return loadReports().then(function () {
                        if (state.type) openReportDetail(state.type);
                        var listEl = document.getElementById('reportsListContainer');
                        if (listEl) listEl.scrollIntoView({ behavior: 'smooth', block: 'start' });
                    });
                } else if (typeof showNotification === 'function') {
                    showNotification((result.data && result.data.message) || 'Не удалось сформировать отчёт', 'error');
                }
            }).catch(function (err) {
                if (typeof showNotification === 'function') {
                    showNotification((err && err.message) || 'Не удалось сформировать отчёт', 'error');
                }
            });
        });
    }

    if (monthlyMetricsForm) {
        monthlyMetricsForm.addEventListener('submit', function (e) {
            e.preventDefault();
            var month = monthlyReportMonth ? monthlyReportMonth.value : '';
            var departmentEl = document.getElementById('monthlyReportDepartment');
            var department = departmentEl ? departmentEl.value : '';
            var noteEl = document.getElementById('monthlyReportNote');
            var note = noteEl ? noteEl.value.trim() : '';
            var metrics = collectReportMetrics(monthlyMetricsForm, 'monthly', department);
            var monthlyPhotos = monthlyPhotoPicker ? monthlyPhotoPicker.getFiles() : [];
            if (!month) {
                if (typeof showNotification === 'function') showNotification('Выберите месяц', 'error');
                return;
            }
            if (!department) {
                if (typeof showNotification === 'function') showNotification('Выберите отдел', 'error');
                return;
            }
            if (!Object.keys(metrics).length && !monthlyPhotos.length) {
                if (typeof showNotification === 'function') showNotification('Заполните показатели или добавьте фото', 'error');
                return;
            }
            submitReportWithPayload({
                reportPeriod: 'month',
                reportDataType: 'operational',
                reportMonth: month,
                reportDepartment: department,
                reportNote: note,
                metrics: metrics
            }, { photoFiles: monthlyPhotos }).then(function (result) {
                if (result.ok) {
                    if (monthlyPhotoPicker) monthlyPhotoPicker.clear();
                    if (typeof showNotification === 'function') {
                        showNotification('Показатели за ' + formatReportMonthLabel(month) + ' сохранены', 'success');
                    }
                    syncDepartmentSelection(department, { silent: true });
                    state.type = 'operational';
                    if (reportsTypeFilter) reportsTypeFilter.value = 'operational';
                    return loadReports().then(function () {
                        syncDepartmentSelection(department, { silent: true });
                        openReportDetail('operational');
                        var block = document.getElementById('monthlyMetricsBlock');
                        if (block) block.scrollIntoView({ behavior: 'smooth', block: 'start' });
                    });
                } else if (typeof showNotification === 'function') {
                    showNotification((result.data && result.data.message) || 'Не удалось сохранить показатели', 'error');
                }
            }).catch(function (err) {
                if (typeof showNotification === 'function') {
                    showNotification((err && err.message) || 'Не удалось сохранить показатели', 'error');
                }
            });
        });
    }

    if (reportPeriod) reportPeriod.addEventListener('change', syncReportModalMetricsVisibility);
    if (reportDataType) reportDataType.addEventListener('change', syncReportModalMetricsVisibility);
    if (reportDepartment) {
        reportDepartment.addEventListener('change', function () {
            renderModalMetricsGrid({});
        });
    }

    if (monthlyReportDepartment) {
        monthlyReportDepartment.addEventListener('change', function () {
            syncDepartmentSelection(monthlyReportDepartment.value, { silent: false });
        });
    }
    if (monthlyReportMonth) {
        monthlyReportMonth.addEventListener('change', function () {
            updateMonthlyFormFromExisting();
        });
    }
    if (reportsDepartmentFilter) {
        reportsDepartmentFilter.addEventListener('change', function () {
            syncDepartmentSelection(reportsDepartmentFilter.value, { silent: false });
        });
    }

    if (reportsDetailClose) reportsDetailClose.addEventListener('click', closeReportDetail);

    document.querySelectorAll('.reports-view-btn').forEach(function (btn) {
        btn.addEventListener('click', function (e) {
            e.stopPropagation();
            var category = btn.getAttribute('data-category');
            if (category) {
                state.type = category;
                if (reportsTypeFilter) reportsTypeFilter.value = category;
                openReportDetail(category);
                renderReportsList();
            }
        });
    });

    if (reportsCardsGrid) {
        reportsCardsGrid.querySelectorAll('.reports-card').forEach(function (card) {
            card.addEventListener('click', function (e) {
                if (e.target.closest('.reports-context-trigger') || e.target.closest('.reports-context-menu') || e.target.closest('.reports-view-btn')) return;
                var category = card.getAttribute('data-category');
                if (!category) return;
                state.type = category;
                if (reportsTypeFilter) reportsTypeFilter.value = category;
                openReportDetail(category);
                renderReportsList();
            });
        });
    }

    var activeContextMenu = null;
    function closeContextMenu() {
        if (activeContextMenu) {
            activeContextMenu.classList.remove('is-open');
            activeContextMenu.setAttribute('aria-hidden', 'true');
            activeContextMenu = null;
        }
    }

    document.querySelectorAll('.reports-context-trigger').forEach(function (trigger) {
        trigger.addEventListener('click', function (e) {
            e.stopPropagation();
            const card = trigger.closest('.reports-card');
            const menu = card ? card.querySelector('.reports-context-menu') : null;
            if (!menu) return;
            if (activeContextMenu === menu) { closeContextMenu(); return; }
            closeContextMenu();
            menu.classList.add('is-open');
            menu.setAttribute('aria-hidden', 'false');
            activeContextMenu = menu;
        });
    });

    document.querySelectorAll('.reports-context-item').forEach(function (item) {
        item.addEventListener('click', function (e) {
            e.stopPropagation();
            const action = item.getAttribute('data-action');
            const card = item.closest('.reports-card');
            const category = card ? card.getAttribute('data-category') : '';
            const title = card ? (card.getAttribute('data-title') || 'Отчет') : 'Отчет';
            const reports = category ? getReportsByCategory(category) : getFilteredReports();
            closeContextMenu();
            if (action === 'pdf' || action === 'excel') {
                downloadReportsCsv(reports, (category || 'reports') + '.csv');
                if (typeof showNotification === 'function') {
                    showNotification('Файл CSV скачан: ' + title, 'success');
                }
            } else if (action === 'email') {
                var subject = encodeURIComponent('Отчёты: ' + title);
                var body = encodeURIComponent('Список отчётов категории «' + title + '» (' + reports.length + ' шт.)');
                window.location.href = 'mailto:?subject=' + subject + '&body=' + body;
            }
        });
    });
    document.addEventListener('click', function () { closeContextMenu(); });

    if (reportsSearch) {
        reportsSearch.addEventListener('input', function () {
            applyReportsSearch(reportsSearch.value);
        });
        reportsSearch.addEventListener('keydown', function (e) {
            if (e.key === 'Escape') applyReportsSearch('');
        });
    }
    if (reportsSearchClear) {
        reportsSearchClear.addEventListener('click', function () {
            applyReportsSearch('');
            if (reportsSearch) reportsSearch.focus();
        });
    }
    if (reportsSort) {
        reportsSort.addEventListener('change', function () {
            state.sort = reportsSort.value;
            filterAndSortCards();
            renderReportsList();
        });
    }
    if (reportsApplyFiltersBtn) reportsApplyFiltersBtn.addEventListener('click', applySidebarFilters);
    if (reportsResetFiltersBtn) reportsResetFiltersBtn.addEventListener('click', resetSidebarFilters);

    if (reportsListContainer) {
        reportsListContainer.addEventListener('click', function (e) {
            var openBtn = e.target.closest('.reports-open-btn');
            if (openBtn) {
                openReportFromList(findReportById(openBtn.getAttribute('data-id')));
                return;
            }
            var exportBtn = e.target.closest('.reports-export-btn');
            if (exportBtn) {
                var report = findReportById(exportBtn.getAttribute('data-id'));
                if (report) {
                    downloadReportsCsv([report], 'report-' + report.id + '.csv');
                    if (typeof showNotification === 'function') showNotification('CSV экспортирован', 'success');
                }
                return;
            }
            var emailBtn = e.target.closest('.reports-email-btn');
            if (emailBtn) {
                var rep = findReportById(emailBtn.getAttribute('data-id'));
                if (rep) {
                    var subj = encodeURIComponent(rep.title);
                    var b = encodeURIComponent(rep.description || rep.title);
                    window.location.href = 'mailto:?subject=' + subj + '&body=' + b;
                }
            }
        });
    }

    loadReports();
    filterAndSortCards();
    syncReportsSearchClear();
    syncReportModalMetricsVisibility();
}

// ===== АНАЛИТИЧЕСКИЕ ОТЧЁТЫ: ВВОД ДАННЫХ И ПОСТРОЕНИЕ ГРАФИКА =====
var ANALYTICAL_CHART_STORAGE_KEY = 'analyticalChartData';

function getDefaultAnalyticalChartData() {
    return {
        labels: ['Эффективность', 'Скорость', 'Качество', 'Тренд'],
        values: [75, 82, 90, 68]
    };
}

function getAnalyticalChartData() {
    try {
        var raw = localStorage.getItem(ANALYTICAL_CHART_STORAGE_KEY);
        if (raw) {
            var data = JSON.parse(raw);
            if (data && Array.isArray(data.labels) && Array.isArray(data.values) && data.labels.length === data.values.length) {
                return data;
            }
        }
    } catch (e) {
        if (typeof DEBUG !== 'undefined' && DEBUG) { console.warn('analyticalChart load', e); }
    }
    return getDefaultAnalyticalChartData();
}

function saveAnalyticalChartData(data) {
    try {
        localStorage.setItem(ANALYTICAL_CHART_STORAGE_KEY, JSON.stringify(data));
        syncUserSettingsToSupabase();
    } catch (e) {
        if (typeof DEBUG !== 'undefined' && DEBUG) { console.warn('analyticalChart save', e); }
    }
}

function initAnalyticalChartBlock(container) {
    if (!container) return;
    var rowsEl = container.querySelector('#analyticalChartRows');
    var canvasWrap = container.querySelector('#analyticalChartCanvasWrap');
    var addRowBtn = container.querySelector('#analyticalAddRow');
    var buildBtn = container.querySelector('#analyticalBuildChart');
    var resetBtn = container.querySelector('#analyticalResetData');
    if (!rowsEl || !canvasWrap) return;

    var maxBarHeight = 220;

    function createRow(label, value) {
        var row = document.createElement('div');
        row.className = 'analytical-chart-row flex gap-sm align-items-center mb-sm';
        var labelInput = document.createElement('input');
        labelInput.type = 'text';
        labelInput.className = 'form-input analytical-input-label';
        labelInput.placeholder = 'Название показателя';
        labelInput.value = label || '';
        labelInput.setAttribute('aria-label', 'Название показателя');
        var valueInput = document.createElement('input');
        valueInput.type = 'number';
        valueInput.min = 0;
        valueInput.max = 100;
        valueInput.className = 'form-input analytical-input-value';
        valueInput.placeholder = '0–100';
        valueInput.value = value !== undefined ? value : '';
        valueInput.setAttribute('aria-label', 'Значение');
        var removeBtn = document.createElement('button');
        removeBtn.type = 'button';
        removeBtn.className = 'btn btn-ghost btn-small analytical-remove-row';
        removeBtn.textContent = 'Удалить';
        removeBtn.setAttribute('aria-label', 'Удалить строку');
        row.appendChild(labelInput);
        row.appendChild(valueInput);
        row.appendChild(removeBtn);
        removeBtn.addEventListener('click', function() {
            if (rowsEl.querySelectorAll('.analytical-chart-row').length > 1) {
                row.remove();
            }
        });
        return row;
    }

    function renderRows(data) {
        rowsEl.innerHTML = '';
        var labels = data.labels || [];
        var values = data.values || [];
        for (var i = 0; i < Math.max(labels.length, values.length, 1); i++) {
            rowsEl.appendChild(createRow(labels[i], values[i]));
        }
    }

    function getDataFromRows() {
        var rows = rowsEl.querySelectorAll('.analytical-chart-row');
        var labels = [];
        var values = [];
        rows.forEach(function(row) {
            var labelInp = row.querySelector('.analytical-input-label');
            var valInp = row.querySelector('.analytical-input-value');
            var name = labelInp && labelInp.value ? labelInp.value.trim() : '';
            var num = valInp && valInp.value !== '' ? parseInt(valInp.value, 10) : NaN;
            if (isNaN(num) || num < 0) num = 0;
            if (num > 100) num = 100;
            labels.push(name || 'Показатель');
            values.push(num);
        });
        return { labels: labels, values: values };
    }

    function renderChart(data) {
        canvasWrap.innerHTML = '';
        if (!data.labels.length) return;
        // Объёмный график: линия тренда с заливкой (рост/падение данных)
        var values = data.values.map(function(v) { return Math.min(100, Math.max(0, Number(v) || 0)); });
        var labels = data.labels;
        var n = values.length;
        var maxVal = Math.max.apply(null, values.concat([100]));
        var minVal = Math.min.apply(null, values.concat([0]));
        var range = maxVal - minVal || 1;
        var pad = 24;
        var wrapWidth = canvasWrap.offsetWidth || canvasWrap.parentElement && canvasWrap.parentElement.offsetWidth;
        var w = Math.max(280, wrapWidth || 500);
        var h = 220;
        var chartW = w - pad * 2;
        var chartH = h - pad * 2;
        var stepX = n > 1 ? chartW / (n - 1) : chartW;
        var scaleY = function(v) {
            return chartH - ((v - minVal) / range) * chartH;
        };
        var points = [];
        for (var i = 0; i < n; i++) {
            points.push(pad + i * stepX + ',' + (pad + scaleY(values[i])));
        }
        var linePath = 'M' + points.join(' L');
        var areaPath = 'M' + (pad) + ',' + (pad + chartH) + ' L' + points.join(' L') + ' L' + (pad + (n - 1) * stepX) + ',' + (pad + chartH) + ' Z';
        var svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
        svg.setAttribute('viewBox', '0 0 ' + w + ' ' + h);
        svg.setAttribute('class', 'analytical-volume-chart');
        svg.setAttribute('role', 'img');
        svg.setAttribute('aria-label', 'Объёмный график: рост и падение показателей');
        var defs = document.createElementNS('http://www.w3.org/2000/svg', 'defs');
        var grad = document.createElementNS('http://www.w3.org/2000/svg', 'linearGradient');
        grad.setAttribute('id', 'analyticalVolumeGrad');
        grad.setAttribute('x1', '0%');
        grad.setAttribute('y1', '0%');
        grad.setAttribute('x2', '0%');
        grad.setAttribute('y2', '100%');
        var stop1 = document.createElementNS('http://www.w3.org/2000/svg', 'stop');
        stop1.setAttribute('offset', '0%');
        stop1.setAttribute('stop-color', 'hsla(120, 60%, 50%, 0.5)');
        var stop2 = document.createElementNS('http://www.w3.org/2000/svg', 'stop');
        stop2.setAttribute('offset', '100%');
        stop2.setAttribute('stop-color', 'hsla(120, 50%, 35%, 0.15)');
        grad.appendChild(stop1);
        grad.appendChild(stop2);
        defs.appendChild(grad);
        svg.appendChild(defs);
        var area = document.createElementNS('http://www.w3.org/2000/svg', 'path');
        area.setAttribute('d', areaPath);
        area.setAttribute('fill', 'url(#analyticalVolumeGrad)');
        area.setAttribute('class', 'analytical-volume-area');
        var line = document.createElementNS('http://www.w3.org/2000/svg', 'path');
        line.setAttribute('d', linePath);
        line.setAttribute('fill', 'none');
        line.setAttribute('stroke', 'hsla(120, 55%, 55%, 0.9)');
        line.setAttribute('stroke-width', '2.5');
        line.setAttribute('stroke-linecap', 'round');
        line.setAttribute('stroke-linejoin', 'round');
        line.setAttribute('class', 'analytical-volume-line');
        svg.appendChild(area);
        svg.appendChild(line);
        canvasWrap.appendChild(svg);
        var legend = document.createElement('div');
        legend.className = 'analytical-volume-legend';
        for (var j = 0; j < n; j++) {
            var item = document.createElement('span');
            item.className = 'analytical-volume-legend-item';
            item.textContent = labels[j] + ' ' + values[j] + '%';
            legend.appendChild(item);
        }
        canvasWrap.appendChild(legend);
    }

    function buildChart() {
        var data = getDataFromRows();
        saveAnalyticalChartData(data);
        renderChart(data);
        if (typeof showNotification === 'function') {
            showNotification('График построен', 'success');
        }
    }

    function resetData() {
        var data = getDefaultAnalyticalChartData();
        saveAnalyticalChartData(data);
        renderRows(data);
        renderChart(data);
        if (typeof showNotification === 'function') {
            showNotification('Данные сброшены', 'info');
        }
    }

    addRowBtn.addEventListener('click', function() {
        rowsEl.appendChild(createRow('', ''));
    });
    buildBtn.addEventListener('click', buildChart);
    resetBtn.addEventListener('click', resetData);

    var data = getAnalyticalChartData();
    renderRows(data);
    renderChart(data);
}

// ===== ГРАФИК ВЫПОЛНЕНИЯ ЗАДАЧ ПО МЕСЯЦАМ =====
// Поле для создания/редактирования: столбчатая диаграмма, редактирование значений, сохранение в localStorage

var TASK_CHART_STORAGE_KEY = 'taskCompletionChartData';

function getDefaultTaskChartData() {
    var months = ['Янв', 'Фев', 'Мар', 'Апр', 'Май', 'Июн', 'Июл', 'Авг', 'Сен', 'Окт', 'Ноя', 'Дек'];
    var values = [72, 85, 78, 92, 88, 95, 90, 87, 93, 89, 91, 98];
    return { labels: months, values: values };
}

function getTaskChartData() {
    try {
        var raw = localStorage.getItem(TASK_CHART_STORAGE_KEY);
        if (raw) {
            var data = JSON.parse(raw);
            if (data && Array.isArray(data.labels) && Array.isArray(data.values) && data.labels.length === data.values.length) {
                return data;
            }
        }
    } catch (e) {
        if (typeof DEBUG !== 'undefined' && DEBUG) { console.warn('taskChart load', e); }
    }
    return getDefaultTaskChartData();
}

function saveTaskChartData(data) {
    try {
        localStorage.setItem(TASK_CHART_STORAGE_KEY, JSON.stringify(data));
        syncUserSettingsToSupabase();
    } catch (e) {
        if (typeof DEBUG !== 'undefined' && DEBUG) { console.warn('taskChart save', e); }
    }
}

function initTaskCompletionChart() {
    var container = document.getElementById('taskChartContainer');
    var canvasWrap = document.getElementById('taskChartCanvasWrap');
    var editPanel = document.getElementById('taskChartEditPanel');
    var editGrid = document.getElementById('taskChartEditGrid');
    var editBtn = document.getElementById('taskChartEditBtn');
    var resetBtn = document.getElementById('taskChartResetBtn');
    var applyBtn = document.getElementById('taskChartApplyBtn');
    var cancelBtn = document.getElementById('taskChartCancelEditBtn');

    if (!container || !canvasWrap) return;

    var chartData = getTaskChartData();
    // Высота области столбцов (совпадает с .task-chart-bar-area): столбики не выходят за рамки
    var maxBarHeight = 240;

    function renderChart() {
        chartData = getTaskChartData();
        var maxVal = Math.max.apply(null, chartData.values.concat([100]));
        canvasWrap.innerHTML = '';
        chartData.labels.forEach(function(label, i) {
            var value = Math.min(100, Math.max(0, Number(chartData.values[i]) || 0));
            var heightPct = maxVal > 0 ? (value / maxVal) * 100 : 0;
            var wrap = document.createElement('div');
            wrap.className = 'task-chart-bar-wrap';
            var barArea = document.createElement('div');
            barArea.className = 'task-chart-bar-area';
            var bar = document.createElement('div');
            bar.className = 'task-chart-bar';
            bar.style.height = heightPct + '%';
            // Цвет от процента: чем ниже — краснее, чем выше — зелёнее (прозрачные столбцы)
            var hue = (value / 100) * 120; // 0 = красный, 120 = зелёный
            var colorTop = 'hsla(' + hue + ', 70%, 55%, 0.55)';
            var colorBottom = 'hsla(' + hue + ', 70%, 38%, 0.5)';
            bar.style.background = 'linear-gradient(180deg, ' + colorTop + ' 0%, ' + colorBottom + ' 100%)';
            bar.setAttribute('role', 'img');
            bar.setAttribute('aria-label', label + ' ' + value + '%');
            barArea.appendChild(bar);
            wrap.appendChild(barArea);
            var labelEl = document.createElement('div');
            labelEl.className = 'task-chart-bar-label';
            labelEl.textContent = label;
            var valueEl = document.createElement('div');
            valueEl.className = 'task-chart-bar-value';
            valueEl.textContent = value + '%';
            wrap.appendChild(valueEl);
            wrap.appendChild(labelEl);
            canvasWrap.appendChild(wrap);
        });
    }

    function renderEditGrid() {
        editGrid.innerHTML = '';
        chartData.labels.forEach(function(label, i) {
            var cell = document.createElement('div');
            cell.className = 'task-chart-edit-cell';
            var labelEl = document.createElement('label');
            labelEl.textContent = label;
            labelEl.setAttribute('for', 'task-chart-input-' + i);
            var input = document.createElement('input');
            input.type = 'number';
            input.min = 0;
            input.max = 100;
            input.step = 1;
            input.id = 'task-chart-input-' + i;
            input.value = chartData.values[i];
            input.setAttribute('aria-label', label + ' процент');
            cell.appendChild(labelEl);
            cell.appendChild(input);
            editGrid.appendChild(cell);
        });
    }

    function openEditPanel() {
        renderEditGrid();
        if (editPanel) editPanel.style.display = 'block';
        if (editBtn) editBtn.textContent = 'Скрыть редактирование';
        editBtn.setAttribute('data-editing', 'true');
    }

    function closeEditPanel() {
        if (editPanel) editPanel.style.display = 'none';
        if (editBtn) {
            editBtn.textContent = 'Редактировать';
            editBtn.removeAttribute('data-editing');
        }
    }

    function applyEdit() {
        var inputs = editGrid.querySelectorAll('input');
        var newValues = [];
        var ok = true;
        for (var i = 0; i < inputs.length; i++) {
            var num = parseInt(inputs[i].value, 10);
            if (isNaN(num) || num < 0 || num > 100) {
                num = Math.min(100, Math.max(0, isNaN(num) ? 0 : num));
                ok = false;
            }
            newValues.push(num);
        }
        chartData.values = newValues;
        saveTaskChartData(chartData);
        renderChart();
        closeEditPanel();
        if (typeof showNotification === 'function') {
            showNotification('Данные графика обновлены', 'success');
        }
    }

    function resetChart() {
        chartData = getDefaultTaskChartData();
        saveTaskChartData(chartData);
        renderChart();
        closeEditPanel();
        if (typeof showNotification === 'function') {
            showNotification('График сброшен к примеру', 'info');
        }
    }

    if (editBtn) {
        editBtn.addEventListener('click', function() {
            if (editBtn.getAttribute('data-editing') === 'true') {
                closeEditPanel();
            } else {
                openEditPanel();
            }
        });
    }
    if (resetBtn) resetBtn.addEventListener('click', resetChart);
    if (applyBtn) applyBtn.addEventListener('click', applyEdit);
    if (cancelBtn) cancelBtn.addEventListener('click', closeEditPanel);

    renderChart();
}

// ===== ПОЛНАЯ ИНТЕГРАЦИЯ С SUPABASE =====

function syncUserSettingsToSupabase() {}

function loadUserSettingsFromSupabase() {
    return Promise.resolve();
}

function initSiteContentFromSupabase() {
    if (typeof window.LeshozDB === 'undefined' || !LeshozDB.isEnabled()) return;
    if (document.getElementById('documentsPage')) return;
    if (document.getElementById('kbArticlesList')) renderKnowledgeArticlesFromDb();
}

// ===== КУРСЫ: ПРОГРЕСС И УРОКИ =====

var COURSE_PROGRESS_KEY = 'leshoz_course_progress';

var COURSES_FALLBACK = {
    'safety-forest': { id: 'safety-forest', icon: '🛡️', title: 'Техника безопасности в лесу', duration: '4 часа', level: 'Базовый', category: 'safety',
        description: 'Комплексный курс по соблюдению правил безопасности при работе в лесных массивах. Изучение работы с инструментами, оборудованием и техникой безопасности.',
        search_tags: 'техника безопасности лес',
        modules: ['Введение и нормативная база', 'Средства индивидуальной защиты', 'Работа с механизмами', 'Действия в нештатных ситуациях', 'Итоговый тест'] },
    'chainsaw': { id: 'chainsaw', icon: '🔧', title: 'Работа с бензопилой', duration: '3 часа', level: 'Средний', category: 'tools',
        description: 'Подробное руководство по безопасной работе с бензопилой. Техника работы, правила безопасности и обслуживание инструмента.',
        search_tags: 'бензопила инструмент',
        modules: ['Устройство и подготовка', 'Техника распила', 'ТБ при валке', 'Обслуживание и хранение', 'Практическое задание'] },
    'planting': { id: 'planting', icon: '🌲', title: 'Посадка саженцев', duration: '2.5 часа', level: 'Базовый', category: 'reforestation',
        description: 'Пошаговая инструкция по правильной посадке саженцев различных пород деревьев. Включает схемы, рекомендации по уходу и сезонные особенности.',
        search_tags: 'посадка саженцев',
        modules: ['Выбор саженцев', 'Подготовка почвы', 'Технология посадки', 'Уход после посадки', 'Контроль приживаемости'] },
    'ecology': { id: 'ecology', icon: '🌿', title: 'Экология и охрана природы', duration: '5 часов', level: 'Продвинутый', category: 'ecology',
        description: 'Изучение экологических норм и правил работы в лесном хозяйстве. Охрана природы, сохранение биоразнообразия и устойчивое развитие.',
        search_tags: 'экология охрана природы',
        modules: ['Экологическое законодательство', 'Охраняемые виды', 'Мониторинг среды', 'Восстановление экосистем', 'Итоговый проект'] },
    'reforestation': { id: 'reforestation', icon: '🌳', title: 'Лесовосстановление', duration: '6 часов', level: 'Продвинутый', category: 'reforestation',
        description: 'Методы и техники восстановления лесных массивов. Планирование работ, выбор пород и уход за молодыми насаждениями.',
        search_tags: 'лесовосстановление',
        modules: ['Диагностика участка', 'План восстановления', 'Посадочные работы', 'Уход и мониторинг', 'Отчётность'] },
    'first-aid': { id: 'first-aid', icon: '⚡', title: 'Первая помощь в лесу', duration: '3.5 часа', level: 'Средний', category: 'safety',
        description: 'Основы оказания первой помощи в условиях лесной местности. Действия при травмах, укусах и других экстренных ситуациях.',
        search_tags: 'первая помощь',
        modules: ['Оценка состояния', 'Травмы и кровотечения', 'Укусы и ужаления', 'Эвакуация пострадавшего', 'Отработка сценариев'] },
    'documentation': { id: 'documentation', icon: '📋', title: 'Ведение документации', duration: '2 часа', level: 'Базовый', category: 'tools',
        description: 'Правильное оформление рабочей документации в лесном хозяйстве. Отчеты, акты, журналы и другие документы.',
        search_tags: 'документация отчеты',
        modules: ['Виды документов', 'Заполнение журналов', 'Отчёты по участкам', 'Электронный документооборот', 'Проверка знаний'] },
    'inventory': { id: 'inventory', icon: '🔍', title: 'Инвентаризация леса', duration: '4.5 часа', level: 'Средний', category: 'tools',
        description: 'Методы проведения инвентаризации лесных участков. Оценка состояния деревьев, составление карт и учет ресурсов.',
        search_tags: 'инвентаризация лес',
        modules: ['Подготовка к обследованию', 'Полевые измерения', 'Составление карт', 'Анализ данных', 'Сдача отчёта'] }
};

function enrichCourseWithFallback(course) {
    if (!course || !course.id) return course;
    var fb = COURSES_FALLBACK[course.id];
    if (!fb) return course;
    var dbModules = parseCourseModules(course);
    var fbModules = parseCourseModules(fb);
    return Object.assign({}, fb, course, {
        description: fb.description,
        search_tags: fb.search_tags || course.search_tags,
        category: fb.category || course.category,
        icon: course.icon || fb.icon,
        title: course.title || fb.title,
        duration: course.duration || fb.duration,
        level: course.level || fb.level,
        modules: dbModules.length ? dbModules : fbModules
    });
}

function parseCourseModules(course) {
    var modules = course && course.modules;
    if (typeof modules === 'string') {
        try { modules = JSON.parse(modules); } catch (e) { modules = []; }
    }
    return Array.isArray(modules) ? modules : [];
}

function getCourseProgressMap() {
    try {
        var raw = localStorage.getItem(COURSE_PROGRESS_KEY);
        return raw ? JSON.parse(raw) : {};
    } catch (e) { return {}; }
}

function saveCourseProgressMap(map) {
    try { localStorage.setItem(COURSE_PROGRESS_KEY, JSON.stringify(map)); } catch (e) {}
}

function getCourseUserProgress(courseId) {
    var map = getCourseProgressMap();
    return map[courseId] || { completed: [], testPassed: false };
}

function resolveCourseId(course) {
    if (!course) return '';
    if (typeof course === 'string') return course;
    return course.id || course.slug || '';
}

function getCourseModulesForProgress(course) {
    var modules = parseCourseModules(course);
    if (modules.length) return modules;
    var courseId = resolveCourseId(course);
    if (courseId && COURSES_FALLBACK[courseId]) {
        return parseCourseModules(COURSES_FALLBACK[courseId]);
    }
    return [];
}

function courseProgressPercent(course) {
    var courseId = resolveCourseId(course);
    if (!courseId) return 0;
    var modules = getCourseModulesForProgress(course);
    if (!modules.length) return 0;
    var done = 0;
    for (var i = 0; i < modules.length; i++) {
        if (isModuleCompleted(courseId, i)) done++;
    }
    return Math.round((done / modules.length) * 100);
}

function courseProgressLabel(course) {
    var pct = courseProgressPercent(course);
    if (pct === 0) return 'Не начат';
    if (pct === 100) return 'Завершен';
    return pct + '% завершено';
}

function buildCourseProgressHtml(pct, label) {
    return '<div class="course-progress-header">' +
        '<span class="progress-text">' + escapeHtml(label) + '</span>' +
        '<span class="course-progress-pct" aria-label="Прогресс ' + pct + ' процентов">' + pct + '%</span>' +
        '</div>' +
        '<div class="progress-bar"><div class="progress-fill" style="width:' + pct + '%;"></div></div>';
}

function ensureCourseCardProgressStructure(card) {
    var progressRoot = card && card.querySelector('.course-progress');
    if (!progressRoot) return null;
    var header = progressRoot.querySelector('.course-progress-header');
    var text = progressRoot.querySelector('.progress-text');
    var pctEl = progressRoot.querySelector('.course-progress-pct');
    if (!header) {
        header = document.createElement('div');
        header.className = 'course-progress-header';
        var bar = progressRoot.querySelector('.progress-bar');
        if (text && text.parentNode === progressRoot) {
            progressRoot.removeChild(text);
            header.appendChild(text);
        } else if (!text) {
            text = document.createElement('span');
            text.className = 'progress-text';
            header.appendChild(text);
        }
        pctEl = document.createElement('span');
        pctEl.className = 'course-progress-pct';
        header.appendChild(pctEl);
        progressRoot.insertBefore(header, bar || null);
    } else if (!pctEl) {
        pctEl = document.createElement('span');
        pctEl.className = 'course-progress-pct';
        header.appendChild(pctEl);
    }
    return {
        fill: progressRoot.querySelector('.progress-fill'),
        text: text || progressRoot.querySelector('.progress-text'),
        pctEl: pctEl || progressRoot.querySelector('.course-progress-pct')
    };
}

function updateCourseCardProgressDOM(card, course) {
    if (!card || !course) return;
    var pct = courseProgressPercent(course);
    var label = courseProgressLabel(course);
    var parts = ensureCourseCardProgressStructure(card);
    if (!parts) return;
    if (parts.fill) parts.fill.style.width = pct + '%';
    if (parts.text) parts.text.textContent = label;
    if (parts.pctEl) {
        parts.pctEl.textContent = pct + '%';
        parts.pctEl.setAttribute('aria-label', 'Прогресс ' + pct + ' процентов');
    }
}

function applyCourseProgressToAllCards() {
    var grid = document.getElementById('coursesGrid');
    if (!grid) return;
    var cards = grid.querySelectorAll('.course-card');
    cards.forEach(function(card) {
        var courseId = card.getAttribute('data-course-id');
        if (!courseId) {
            var href = card.getAttribute('href') || '';
            var match = href.match(/[?&]id=([^&]+)/);
            courseId = match ? decodeURIComponent(match[1]) : '';
            if (courseId) card.setAttribute('data-course-id', courseId);
        }
        if (!courseId) return;
        var fallback = COURSES_FALLBACK[courseId] || { id: courseId };
        updateCourseCardProgressDOM(card, fallback);
        fetchCourseById(courseId).then(function(course) {
            if (course) updateCourseCardProgressDOM(card, course);
        });
    });
    updateLearningStats();
}

function updateCourseDetailProgress(course) {
    var pct = courseProgressPercent(course);
    var label = courseProgressLabel(course);
    var fillEl = document.getElementById('courseProgressFill');
    var textEl = document.getElementById('courseProgressText');
    var pctEl = document.getElementById('courseProgressPct');
    if (fillEl) fillEl.style.width = pct + '%';
    if (textEl) textEl.textContent = label;
    if (pctEl) {
        pctEl.textContent = pct + '%';
        pctEl.setAttribute('aria-label', 'Прогресс ' + pct + ' процентов');
    }
}

function isModuleUnlocked() {
    return true;
}

function canCompleteModule(courseId, index) {
    var idx = normalizeModuleIndex(index);
    if (idx === 0) return true;
    return isModuleCompleted(courseId, idx - 1);
}

function isCourseFullyCompleted(courseId, moduleCount) {
    var prog = getCourseUserProgress(courseId);
    if (!moduleCount) return false;
    for (var i = 0; i < moduleCount; i++) {
        if (prog.completed.indexOf(i) < 0) return false;
    }
    return true;
}

function finishCourse(courseId, moduleCount) {
    var map = getCourseProgressMap();
    var completed = [];
    for (var i = 0; i < moduleCount; i++) completed.push(i);
    map[courseId] = { completed: completed, testPassed: true, finishedAt: new Date().toISOString() };
    saveCourseProgressMap(map);
    if (typeof applyCourseProgressToAllCards === 'function') applyCourseProgressToAllCards();
}

function normalizeModuleIndex(index) {
    return parseInt(index, 10) || 0;
}

function isModuleCompleted(courseId, index) {
    var idx = normalizeModuleIndex(index);
    var completed = getCourseUserProgress(courseId).completed || [];
    return completed.some(function(n) { return normalizeModuleIndex(n) === idx; });
}

function markModuleCompleted(courseId, index, moduleCount) {
    var idx = normalizeModuleIndex(index);
    var map = getCourseProgressMap();
    var prog = map[courseId] || { completed: [], testPassed: false };
    if (!isModuleCompleted(courseId, idx)) {
        prog.completed.push(idx);
    }
    prog.completed = prog.completed.map(normalizeModuleIndex).filter(function(v, i, a) {
        return a.indexOf(v) === i;
    }).sort(function(a, b) { return a - b; });
    if (moduleCount && idx === moduleCount - 1) prog.testPassed = true;
    map[courseId] = prog;
    saveCourseProgressMap(map);
    if (typeof applyCourseProgressToAllCards === 'function') applyCourseProgressToAllCards();
    return Promise.resolve(prog);
}

function firstOpenModuleIndex(courseId, moduleCount) {
    var prog = getCourseUserProgress(courseId);
    for (var i = 0; i < moduleCount; i++) {
        if (prog.completed.indexOf(i) < 0) return i;
    }
    return 0;
}

function lessonUrl(courseId, moduleIndex) {
    return 'course-lesson.html?id=' + encodeURIComponent(courseId) + '&module=' + moduleIndex;
}

function fetchCourseById(id) {
    if (typeof window.LeshozDB !== 'undefined' && LeshozDB.isEnabled()) {
        return LeshozDB.fetchCourse(id).then(function(row) {
            if (row) return enrichCourseWithFallback(row);
            return COURSES_FALLBACK[id] || null;
        }).catch(function() {
            return COURSES_FALLBACK[id] || null;
        });
    }
    return Promise.resolve(COURSES_FALLBACK[id] || null);
}

function fetchAllCourses() {
    if (typeof window.LeshozDB !== 'undefined' && LeshozDB.isEnabled()) {
        return LeshozDB.fetchCourses().then(function(rows) {
            if (rows && rows.length) {
                return rows.map(enrichCourseWithFallback).sort(function(a, b) {
                    return (a.sort_order || 0) - (b.sort_order || 0);
                });
            }
            return Object.keys(COURSES_FALLBACK).map(function(k) { return COURSES_FALLBACK[k]; });
        }).catch(function() {
            return Object.keys(COURSES_FALLBACK).map(function(k) { return COURSES_FALLBACK[k]; });
        });
    }
    return Promise.resolve(Object.keys(COURSES_FALLBACK).map(function(k) { return COURSES_FALLBACK[k]; }));
}

function getCourseOverview(courseId, course) {
    if (typeof window.LeshozCourseContent !== 'undefined' && LeshozCourseContent.getOverview) {
        return LeshozCourseContent.getOverview(courseId, course);
    }
    return {
        lead: (course && course.description) || 'Практический курс для сотрудников лесхоза.',
        goals: ['Изучить теорию по теме курса', 'Закрепить материал на примерах', 'Пройти итоговую проверку знаний'],
        audience: 'Сотрудники соответствующего отдела.',
        format: 'Модули с текстом и финальным тестом. Рекомендуем проходить по порядку.'
    };
}

function buildLessonContent(courseId, moduleName, index, total) {
    var isQuiz = index === total - 1 && /тест|проверка/i.test(moduleName);
    if (isQuiz) {
        var questions = (typeof window.LeshozCourseContent !== 'undefined' && LeshozCourseContent.getQuiz)
            ? LeshozCourseContent.getQuiz(courseId)
            : [];
        return { type: 'quiz', questions: questions };
    }
    var block = null;
    if (typeof window.LeshozCourseContent !== 'undefined' && LeshozCourseContent.getLessonBlock) {
        block = LeshozCourseContent.getLessonBlock(courseId, index);
    }
    if (!block) block = {
        lead: 'Модуль «' + moduleName + '» — часть программы обучения.',
        paragraphs: [
            'В этом разделе вы познакомитесь с требованиями и практическими рекомендациями по теме «' + moduleName + '».',
            'Внимательно прочитайте материал, отметьте для себя ключевые правила и примеры из работы вашего участка.',
            'После изучения нажмите «Завершить модуль», чтобы зафиксировать прогресс и перейти дальше.'
        ],
        sections: [
            { title: 'На что обратить внимание', text: 'Сверьте описанные правила с инструкциями вашего отдела и действующими регламентами предприятия.' }
        ],
        points: ['Прочитайте текст модуля', 'Выполните рекомендации на практике', 'Завершите модуль для продолжения']
    };
    return {
        type: 'lesson',
        heading: moduleName,
        lead: block.lead || block.intro,
        paragraphs: block.paragraphs || [block.intro],
        sections: block.sections || [],
        points: block.points || []
    };
}

function renderLessonHtml(lesson) {
    var html = '';
    if (lesson.lead) {
        html += '<p class="course-lesson-lead">' + escapeHtml(lesson.lead) + '</p>';
    }
    (lesson.paragraphs || []).forEach(function(p) {
        html += '<p class="course-lesson-paragraph">' + escapeHtml(p) + '</p>';
    });
    (lesson.sections || []).forEach(function(s) {
        html += '<h3 class="course-lesson-section-title">' + escapeHtml(s.title) + '</h3>';
        html += '<p class="course-lesson-paragraph">' + escapeHtml(s.text) + '</p>';
    });
    if (lesson.points && lesson.points.length) {
        html += '<h3 class="course-lesson-section-title">Кратко запомнить</h3><ul class="course-lesson-list">';
        lesson.points.forEach(function(p) {
            html += '<li>' + escapeHtml(p) + '</li>';
        });
        html += '</ul>';
    }
    return html;
}

function renderCourseAbout(course) {
    var el = document.getElementById('courseAbout');
    if (!el) return;
    var o = getCourseOverview(course.id, course);
    el.innerHTML =
        '<p class="course-about-lead">' + escapeHtml(o.lead) + '</p>' +
        '<h4 class="course-about-subtitle">Чему вы научитесь</h4>' +
        '<ul class="course-lesson-list">' + o.goals.map(function(g) { return '<li>' + escapeHtml(g) + '</li>'; }).join('') + '</ul>' +
        '<p class="text-secondary"><strong>Для кого:</strong> ' + escapeHtml(o.audience) + '</p>' +
        '<p class="text-secondary"><strong>Формат:</strong> ' + escapeHtml(o.format) + '</p>';
}

function updateLearningStats() {
    fetchAllCourses().then(function(courses) {
        var total = courses.length;
        var completed = 0;
        var inProgress = 0;
        var sumPct = 0;
        courses.forEach(function(c) {
            var id = c.id;
            var pct = courseProgressPercent(c);
            sumPct += pct;
            if (pct === 100) completed++;
            else if (pct > 0) inProgress++;
        });
        var nums = document.querySelectorAll('.learning-stats .stat-number');
        if (nums.length >= 4) {
            nums[0].textContent = String(total);
            nums[1].textContent = String(completed);
            nums[2].textContent = String(inProgress);
            nums[3].textContent = (total ? Math.round(sumPct / total) : 0) + '%';
        }
    });
}

function renderCoursesFromDb() {
    var grid = document.getElementById('coursesGrid');
    if (!grid) return;
    fetchAllCourses().then(function(courses) {
        if (!courses.length) return;
        grid.innerHTML = courses.map(function(c) {
            var pct = courseProgressPercent(c);
            var label = courseProgressLabel(c);
            return '<a href="course-detail.html?id=' + encodeURIComponent(c.id) + '" class="course-card" data-course-id="' + escapeHtml(c.id) + '" data-category="' + (c.category || '') + '" data-search="' + escapeHtml(c.search_tags || c.title || '') + '">' +
                '<div class="course-icon">' + (c.icon || '📘') + '</div>' +
                '<h3 class="course-title">' + escapeHtml(c.title) + '</h3>' +
                '<p class="course-description">' + escapeHtml(c.description || '') + '</p>' +
                '<div class="course-meta">' +
                '<span class="course-duration">⏱️ ' + escapeHtml(c.duration || '') + '</span>' +
                '<span class="course-level">📊 ' + escapeHtml(c.level || '') + '</span>' +
                '</div>' +
                '<div class="course-progress">' + buildCourseProgressHtml(pct, label) + '</div>' +
                '<span class="course-card-action">Открыть курс →</span></a>';
        }).join('');
        if (typeof initLearningCenter === 'function') initLearningCenter();
        updateLearningStats();
    });
}

function bindCourseFinishButton(courseId, modules, courseTitle) {
    var finishBtn = document.getElementById('courseFinishBtn');
    var hintEl = document.getElementById('courseFinishHint');
    var allDone = isCourseFullyCompleted(courseId, modules.length);
    if (!finishBtn) return;
    if (allDone) {
        finishBtn.style.display = 'inline-flex';
        finishBtn.disabled = false;
        if (hintEl) hintEl.textContent = 'Все модули пройдены. Подтвердите завершение курса.';
    } else {
        finishBtn.style.display = 'none';
        if (hintEl) {
            var left = modules.length - getCourseUserProgress(courseId).completed.length;
            hintEl.textContent = left > 0
                ? 'Для завершения курса осталось модулей: ' + left + '. Модули можно читать в любом порядке.'
                : '';
        }
    }
    finishBtn.onclick = function() {
        if (!isCourseFullyCompleted(courseId, modules.length)) {
            if (typeof showNotification === 'function') {
                showNotification('Сначала пройдите все модули и итоговый тест', 'warning');
            }
            return;
        }
        finishCourse(courseId, modules.length);
        if (typeof showNotification === 'function') {
            showNotification('Курс «' + courseTitle + '» успешно завершён!', 'success');
        }
        setTimeout(function() { window.location.href = 'learning-center.html'; }, 1200);
    };
}

function renderCourseDetail(course) {
    var modules = parseCourseModules(course);
    var courseId = course.id;
    var pct = courseProgressPercent(course);
    document.title = course.title + ' - ЛесХоз';
    var iconEl = document.getElementById('courseIcon');
    var titleEl = document.getElementById('courseTitle');
    var descEl = document.getElementById('courseDescription');
    var metaEl = document.getElementById('courseMeta');
    var modulesEl = document.getElementById('courseModules');
    var startBtn = document.getElementById('courseStartBtn');
    if (!titleEl) return;
    if (iconEl) iconEl.textContent = course.icon || '📘';
    titleEl.textContent = course.title;
    if (descEl) descEl.textContent = course.description || '';
    renderCourseAbout(course);
    updateCourseDetailProgress(course);
    if (metaEl) {
        metaEl.innerHTML = '<span class="course-duration">⏱️ ' + escapeHtml(course.duration || '') + '</span>' +
            '<span class="course-level">📊 ' + escapeHtml(course.level || '') + '</span>' +
            '<span class="badge badge-primary">' + escapeHtml(pct + '%') + '</span>';
    }
    if (modulesEl) {
        modulesEl.innerHTML = '';
        modules.forEach(function(name, i) {
            var done = isModuleCompleted(courseId, i);
            var preview = buildLessonContent(courseId, name, i, modules.length);
            var shortText = (preview.lead || (preview.paragraphs && preview.paragraphs[0]) || '').slice(0, 120);
            var btn = document.createElement('button');
            btn.type = 'button';
            btn.className = 'course-module-btn' + (done ? ' course-module-done' : ' course-module-active');
            btn.innerHTML = '<span class="course-module-icon" aria-hidden="true">' + (done ? '✓' : '▶') + '</span>' +
                '<span class="course-module-text"><span class="course-module-label">' + (i + 1) + '. ' + escapeHtml(name) + '</span>' +
                (shortText ? '<span class="course-module-preview text-caption">' + escapeHtml(shortText) + (shortText.length >= 120 ? '…' : '') + '</span>' : '') +
                '</span>';
            (function(idx) {
                btn.addEventListener('click', function() {
                    window.location.href = lessonUrl(courseId, idx);
                });
            })(i);
            modulesEl.appendChild(btn);
        });
    }
    if (startBtn) {
        var nextIdx = firstOpenModuleIndex(courseId, modules.length);
        startBtn.textContent = pct === 100 ? 'Повторить обучение' : (pct === 0 ? 'Начать обучение' : 'Продолжить обучение');
        startBtn.onclick = function() {
            window.location.href = lessonUrl(courseId, nextIdx);
        };
    }
    bindCourseFinishButton(courseId, modules, course.title);
}

function initCourseDetailPage() {
    var params = new URLSearchParams(window.location.search);
    var id = params.get('id') || 'safety-forest';
    var fallback = COURSES_FALLBACK[id];
    if (fallback) renderCourseDetail(fallback);
    fetchCourseById(id).then(function(course) {
        if (course) {
            renderCourseDetail(course);
        } else if (!fallback && typeof showNotification === 'function') {
            showNotification('Курс не найден', 'error');
        }
    }).catch(function() {
        if (fallback) renderCourseDetail(fallback);
    });
}

function initCourseLessonPage() {
    var params = new URLSearchParams(window.location.search);
    var courseId = params.get('id') || 'safety-forest';
    var moduleIndex = parseInt(params.get('module'), 10) || 0;
    var backEl = document.getElementById('courseLessonBack');
    if (backEl) backEl.href = 'course-detail.html?id=' + encodeURIComponent(courseId);

    function setupLessonPage(course) {
        if (!course) {
            if (typeof showNotification === 'function') showNotification('Курс не найден', 'error');
            return;
        }
        var modules = parseCourseModules(course);
        moduleIndex = normalizeModuleIndex(moduleIndex);
        if (!modules.length || moduleIndex < 0 || moduleIndex >= modules.length) {
            window.location.href = 'course-detail.html?id=' + encodeURIComponent(courseId);
            return;
        }
        var moduleName = modules[moduleIndex];
        var lesson = buildLessonContent(courseId, moduleName, moduleIndex, modules.length);
        var breadcrumb = document.getElementById('courseLessonBreadcrumb');
        var titleEl = document.getElementById('courseLessonTitle');
        var bodyEl = document.getElementById('courseLessonBody');
        var quizEl = document.getElementById('courseLessonQuiz');
        var completeBtn = document.getElementById('courseLessonCompleteBtn');
        var finishCourseBtn = document.getElementById('courseLessonFinishCourseBtn');
        var nextBtn = document.getElementById('courseLessonNextBtn');
        var hintEl = document.getElementById('courseLessonHint');
        var canComplete = canCompleteModule(courseId, moduleIndex);
        var alreadyDone = isModuleCompleted(courseId, moduleIndex);

        document.title = moduleName + ' — ' + course.title;
        if (breadcrumb) breadcrumb.textContent = 'Модуль ' + (moduleIndex + 1) + ' из ' + modules.length + ' · ' + course.title;
        if (titleEl) titleEl.textContent = moduleName;

        function afterModuleCompleted() {
            completeBtn.disabled = true;
            if (isCourseFullyCompleted(courseId, modules.length) && finishCourseBtn) {
                finishCourseBtn.style.display = 'inline-flex';
                finishCourseBtn.onclick = function() {
                    finishCourse(courseId, modules.length);
                    if (typeof showNotification === 'function') {
                        showNotification('Курс «' + course.title + '» завершён!', 'success');
                    }
                    setTimeout(function() { window.location.href = 'learning-center.html'; }, 1200);
                };
            } else if (moduleIndex < modules.length - 1 && nextBtn) {
                nextBtn.style.display = 'inline-flex';
                nextBtn.textContent = 'Следующий модуль →';
                nextBtn.onclick = function() { window.location.href = lessonUrl(courseId, moduleIndex + 1); };
            } else if (nextBtn) {
                nextBtn.style.display = 'inline-flex';
                nextBtn.textContent = 'К программе курса';
                nextBtn.onclick = function() { window.location.href = 'course-detail.html?id=' + encodeURIComponent(courseId); };
            }
        }

        if (lesson.type === 'quiz' && quizEl) {
            if (bodyEl) {
                bodyEl.innerHTML = '<p class="course-lesson-lead">Итоговая проверка знаний по курсу «' + escapeHtml(course.title) + '».</p>' +
                    '<p class="course-lesson-paragraph">Ответьте на все вопросы. Для зачёта нужно не менее 70% правильных ответов. Перед тестом рекомендуем повторить материалы предыдущих модулей.</p>';
            }
            quizEl.style.display = 'block';
            quizEl.innerHTML = lesson.questions.map(function(item, qi) {
                var opts = item.options.map(function(opt, oi) {
                    return '<label class="course-quiz-option"><input type="radio" name="q' + qi + '" value="' + oi + '"> ' + escapeHtml(opt) + '</label>';
                }).join('');
                return '<div class="course-quiz-item" data-correct="' + item.correct + '"><p class="mb-sm"><strong>' + (qi + 1) + '.</strong> ' + escapeHtml(item.q) + '</p>' + opts + '</div>';
            }).join('');
            if (completeBtn) {
                completeBtn.textContent = alreadyDone ? 'Тест уже сдан' : 'Проверить тест';
                completeBtn.disabled = !!alreadyDone;
                if (!canComplete && !alreadyDone && hintEl) {
                    hintEl.textContent = 'Рекомендуем завершить предыдущие модули перед тестом.';
                }
                if (!alreadyDone) {
                    completeBtn.onclick = function(e) {
                        if (e && e.preventDefault) e.preventDefault();
                        var items = quizEl.querySelectorAll('.course-quiz-item');
                        var correct = 0;
                        items.forEach(function(item, qi) {
                            var picked = quizEl.querySelector('input[name="q' + qi + '"]:checked');
                            if (picked && parseInt(picked.value, 10) === parseInt(item.getAttribute('data-correct'), 10)) correct++;
                        });
                        var score = Math.round((correct / items.length) * 100);
                        if (score < 70) {
                            if (typeof showNotification === 'function') showNotification('Результат ' + score + '%. Нужно минимум 70%. Попробуйте снова.', 'error');
                            return;
                        }
                        markModuleCompleted(courseId, moduleIndex, modules.length).then(function() {
                            if (typeof showNotification === 'function') showNotification('Тест сдан! Результат: ' + score + '%', 'success');
                            completeBtn.textContent = 'Тест сдан';
                            afterModuleCompleted();
                        }).catch(function(err) {
                            if (typeof showNotification === 'function') {
                                showNotification('Ошибка сохранения: ' + ((err && err.message) || 'повторите попытку'), 'error');
                            }
                        });
                    };
                }
            }
        } else {
            if (quizEl) quizEl.style.display = 'none';
            if (bodyEl) bodyEl.innerHTML = renderLessonHtml(lesson);
            if (completeBtn) {
                completeBtn.textContent = alreadyDone ? 'Модуль уже пройден' : 'Завершить модуль';
                completeBtn.disabled = !!alreadyDone;
                if (!canComplete && !alreadyDone && hintEl) {
                    hintEl.textContent = 'Рекомендуем сначала завершить модуль ' + moduleIndex + '. Кнопка всё равно сохранит прогресс.';
                } else if (hintEl) {
                    hintEl.textContent = 'Прочитайте текст и нажмите «Завершить модуль», чтобы сохранить прогресс.';
                }
                if (!alreadyDone) {
                    completeBtn.onclick = function(e) {
                        if (e && e.preventDefault) e.preventDefault();
                        completeBtn.disabled = true;
                        markModuleCompleted(courseId, moduleIndex, modules.length).then(function() {
                            if (typeof showNotification === 'function') showNotification('Модуль завершён', 'success');
                            completeBtn.textContent = 'Модуль пройден';
                            afterModuleCompleted();
                        }).catch(function(err) {
                            completeBtn.disabled = false;
                            if (typeof showNotification === 'function') {
                                showNotification('Ошибка сохранения: ' + ((err && err.message) || 'повторите попытку'), 'error');
                            }
                        });
                    };
                }
            }
        }

        if (alreadyDone) {
            afterModuleCompleted();
        }
    }

    var fallbackCourse = COURSES_FALLBACK[courseId];
    if (fallbackCourse) setupLessonPage(fallbackCourse);
    fetchCourseById(courseId).then(function(course) {
        if (course) setupLessonPage(course);
        else if (!fallbackCourse) setupLessonPage(null);
    }).catch(function() {
        setupLessonPage(fallbackCourse || null);
    });
}

// ===== РАЗДЕЛ «ДОКУМЕНТЫ» (tools-documents.html) =====

var DOCUMENTS_FAVORITES_KEY = 'leshoz_doc_favorites';

function getDocumentFavorites() {
    try {
        var raw = localStorage.getItem(DOCUMENTS_FAVORITES_KEY);
        return raw ? JSON.parse(raw) : [];
    } catch (e) { return []; }
}

function toggleDocumentFavorite(id) {
    if (!id) return false;
    try {
        var list = getDocumentFavorites();
        var idx = list.indexOf(id);
        if (idx >= 0) list.splice(idx, 1);
        else list.push(id);
        localStorage.setItem(DOCUMENTS_FAVORITES_KEY, JSON.stringify(list));
        return list.indexOf(id) >= 0;
    } catch (e) {
        return false;
    }
}

function isDocumentFavorite(id) {
    return getDocumentFavorites().indexOf(id) >= 0;
}

function formatFileSize(bytes) {
    var n = Number(bytes) || 0;
    if (n < 1024) return n + ' Б';
    if (n < 1024 * 1024) return (n / 1024).toFixed(1) + ' КБ';
    if (n < 1024 * 1024 * 1024) return (n / (1024 * 1024)).toFixed(1) + ' МБ';
    return (n / (1024 * 1024 * 1024)).toFixed(2) + ' ГБ';
}

function formatDocumentDate(dateStr) {
    if (!dateStr) return '—';
    var d = new Date(dateStr);
    if (isNaN(d.getTime())) return dateStr;
    var now = new Date();
    var diffMs = now - d;
    var diffDays = Math.floor(diffMs / (1000 * 60 * 60 * 24));
    if (diffDays <= 0) return 'Сегодня';
    if (diffDays === 1) return 'Вчера';
    if (diffDays < 7) return diffDays + ' дн. назад';
    if (diffDays < 30) return Math.floor(diffDays / 7) + ' нед. назад';
    return d.toLocaleDateString('ru-RU', { day: 'numeric', month: 'long', year: 'numeric' });
}

function getDocumentFileIcon(doc) {
    var mime = (doc.mime_type || '').toLowerCase();
    var name = (doc.file_name || doc.title || '').toLowerCase();
    if (mime.indexOf('pdf') >= 0 || name.endsWith('.pdf')) return '📕';
    if (mime.indexOf('word') >= 0 || name.endsWith('.doc') || name.endsWith('.docx')) return '📝';
    if (mime.indexOf('sheet') >= 0 || mime.indexOf('excel') >= 0 || name.endsWith('.xls') || name.endsWith('.xlsx')) return '📊';
    if (mime.indexOf('presentation') >= 0 || name.endsWith('.ppt') || name.endsWith('.pptx')) return '📽️';
    if (mime.indexOf('image') >= 0) return '🖼️';
    if (mime.indexOf('zip') >= 0 || name.endsWith('.zip')) return '🗜️';
    if (name.endsWith('.txt') || name.endsWith('.csv')) return '📃';
    return '📄';
}

function initDocumentsPage() {
    var allDocuments = [];
    var categories = [];
    var categoryMap = {};
    var userEmail = '';
    var state = {
        search: '',
        categoryId: '',
        sort: 'date-desc',
        quick: 'all'
    };

    var searchEl = document.getElementById('documentsSearch');
    var categoryFilterEl = document.getElementById('documentsCategoryFilter');
    var sortEl = document.getElementById('documentsSort');
    var listContainer = document.getElementById('documentsListContainer');
    var categoriesGrid = document.getElementById('documentCategoriesGrid');
    var listTitleEl = document.getElementById('documentsListTitle');
    var resultCountEl = document.getElementById('documentsResultCount');
    var uploadBtn = document.getElementById('uploadDocumentBtn');
    var uploadModal = document.getElementById('uploadDocumentModal');
    var uploadForm = document.getElementById('uploadDocumentForm');
    var uploadClose = document.getElementById('uploadDocumentModalClose');
    var uploadCancel = document.getElementById('uploadDocumentCancel');
    var fileInput = document.getElementById('documentFileInput');
    var titleInput = document.getElementById('documentTitleInput');
    var categoryInput = document.getElementById('documentCategoryInput');
    var quickFilters = document.getElementById('documentsQuickFilters');

    if (!listContainer) return;

    function getCategoryTitle(id) {
        return (categoryMap[id] && categoryMap[id].title) || id || 'Без категории';
    }

    function countByCategory(id) {
        return allDocuments.filter(function (d) { return d.category_id === id; }).length;
    }

    function populateCategorySelects() {
        var options = categories.map(function (c) {
            return '<option value="' + escapeHtml(c.id) + '">' + escapeHtml(c.title) + '</option>';
        }).join('');
        if (categoryFilterEl) {
            categoryFilterEl.innerHTML = '<option value="">Все категории</option>' + options;
            if (state.categoryId) categoryFilterEl.value = state.categoryId;
        }
        if (categoryInput) categoryInput.innerHTML = options;
    }

    function renderCategories() {
        if (!categoriesGrid) return;
        if (!categories.length) {
            categoriesGrid.innerHTML = '<p class="text-secondary text-small col-span-4">Категории не найдены</p>';
            return;
        }
        categoriesGrid.innerHTML = categories.map(function (c) {
            var count = countByCategory(c.id);
            var active = state.categoryId === c.id ? ' documents-category-card--active' : '';
            return (
                '<button type="button" class="card text-center documents-category-card' + active + '" data-category="' + escapeHtml(c.id) + '">' +
                    '<span class="documents-category-icon">' + (c.icon || '📄') + '</span>' +
                    '<h4>' + escapeHtml(c.title) + '</h4>' +
                    '<p class="text-caption">' + count + ' ' + pluralDocs(count) + '</p>' +
                '</button>'
            );
        }).join('');

        categoriesGrid.querySelectorAll('[data-category]').forEach(function (btn) {
            btn.addEventListener('click', function () {
                var id = btn.getAttribute('data-category') || '';
                state.categoryId = state.categoryId === id ? '' : id;
                state.quick = 'all';
                updateQuickFilterButtons();
                if (categoryFilterEl) categoryFilterEl.value = state.categoryId;
                renderCategories();
                renderDocumentsList();
            });
        });
    }

    function pluralDocs(n) {
        var mod10 = n % 10;
        var mod100 = n % 100;
        if (mod10 === 1 && mod100 !== 11) return 'документ';
        if (mod10 >= 2 && mod10 <= 4 && (mod100 < 10 || mod100 >= 20)) return 'документа';
        return 'документов';
    }

    function hasRealFile(doc) {
        return !!(doc && doc.file_url && String(doc.file_url).trim());
    }

    function ensureDocumentAuth() {
        return LeshozDB.getCurrentEmail().then(function (email) {
            userEmail = email || userEmail || '';
            var password = getStoredPasswordForEmail(userEmail);
            if (!userEmail || !password) {
                return Promise.reject(new Error('NO_AUTH'));
            }
            return LeshozDB.ensureAuthenticated(userEmail, password, {}, false);
        });
    }

    function normalizeSearchText(str) {
        return String(str || '')
            .toLowerCase()
            .replace(/ё/g, 'е')
            .trim();
    }

    function documentMatchesSearch(doc, query) {
        var q = normalizeSearchText(query);
        if (!q) return true;
        var hay = normalizeSearchText([
            doc.title,
            doc.description,
            doc.file_name,
            doc.badge,
            getCategoryTitle(doc.category_id)
        ].join(' '));
        var words = q.split(/\s+/).filter(Boolean);
        return words.every(function (word) {
            return hay.indexOf(word) >= 0;
        });
    }

    function syncSearchClearButton() {
        var clearBtn = document.getElementById('documentsSearchClear');
        if (!clearBtn || !searchEl) return;
        var hasValue = !!searchEl.value.trim();
        clearBtn.hidden = !hasValue;
    }

    function applySearch(value) {
        state.search = value || '';
        if (searchEl && searchEl.value !== state.search) {
            searchEl.value = state.search;
        }
        syncSearchClearButton();
        renderDocumentsList();
    }

    function getFilteredDocuments() {
        var favorites = getDocumentFavorites();
        var q = state.search.trim();
        var weekAgo = Date.now() - 7 * 24 * 60 * 60 * 1000;

        var list = allDocuments.filter(function (doc) {
            if (!hasRealFile(doc)) return false;
            if (state.categoryId && doc.category_id !== state.categoryId) return false;
            if (state.quick === 'mine') {
                if (!userEmail || doc.user_email !== userEmail) return false;
            }
            if (state.quick === 'recent') {
                if (!doc.file_url) return false;
                var created = new Date(doc.created_at).getTime();
                if (isNaN(created) || created < weekAgo) return false;
            }
            if (state.quick === 'favorites') {
                if (favorites.indexOf(doc.id) < 0) return false;
            }
            return documentMatchesSearch(doc, q);
        });

        list.sort(function (a, b) {
            switch (state.sort) {
                case 'date-asc':
                    return String(a.created_at || '').localeCompare(String(b.created_at || ''));
                case 'name-asc':
                    return String(a.title || '').localeCompare(String(b.title || ''), 'ru');
                case 'name-desc':
                    return String(b.title || '').localeCompare(String(a.title || ''), 'ru');
                case 'size-desc':
                    return (Number(b.file_size) || 0) - (Number(a.file_size) || 0);
                case 'size-asc':
                    return (Number(a.file_size) || 0) - (Number(b.file_size) || 0);
                default:
                    return String(b.created_at || '').localeCompare(String(a.created_at || ''));
            }
        });
        return list;
    }

    function updateListTitle(count) {
        if (!listTitleEl) return;
        var titles = {
            all: 'Все документы',
            mine: 'Мои загрузки',
            recent: 'Недавно загруженные',
            favorites: 'Избранное'
        };
        var base = titles[state.quick] || 'Документы';
        if (state.search.trim()) {
            base = 'Результаты поиска';
        } else if (state.categoryId) {
            base = getCategoryTitle(state.categoryId);
        }
        listTitleEl.textContent = base;
        if (resultCountEl) resultCountEl.textContent = count + ' ' + pluralDocs(count);
    }

    function renderStats() {
        var realDocs = allDocuments.filter(hasRealFile);
        var total = realDocs.length;
        var withFiles = total;
        var monthStart = new Date();
        monthStart.setDate(1);
        monthStart.setHours(0, 0, 0, 0);
        var monthCount = realDocs.filter(function (d) {
            var t = new Date(d.created_at).getTime();
            return !isNaN(t) && t >= monthStart.getTime();
        }).length;
        var totalSize = realDocs.reduce(function (sum, d) { return sum + (Number(d.file_size) || 0); }, 0);

        var elTotal = document.getElementById('documentsStatTotal');
        var elFiles = document.getElementById('documentsStatFiles');
        var elMonth = document.getElementById('documentsStatMonth');
        var elSize = document.getElementById('documentsStatSize');
        if (elTotal) elTotal.textContent = String(total);
        if (elFiles) elFiles.textContent = String(withFiles);
        if (elMonth) elMonth.textContent = String(monthCount);
        if (elSize) elSize.textContent = formatFileSize(totalSize);
    }

    function renderDocumentsList() {
        var docs = getFilteredDocuments();
        updateListTitle(docs.length);
        renderStats();
        renderCategories();

        if (!docs.length) {
            var emptyText = state.search.trim()
                ? 'По запросу «' + escapeHtml(state.search.trim()) + '» ничего не найдено.'
                : (state.categoryId || state.quick !== 'all'
                    ? 'Документы не найдены. Измените фильтры или загрузите новый файл.'
                    : 'Пока нет загруженных документов. Нажмите «Загрузить документ», чтобы добавить первый файл.');
            listContainer.innerHTML =
                '<div class="card documents-empty-state">' +
                    '<p class="text-secondary mb-md">' + emptyText + '</p>' +
                    '<button type="button" class="btn btn-primary btn-small" id="documentsEmptyUploadBtn">Загрузить документ</button>' +
                '</div>';
            var emptyBtn = document.getElementById('documentsEmptyUploadBtn');
            if (emptyBtn) emptyBtn.addEventListener('click', openUploadModal);
            return;
        }

        var favorites = getDocumentFavorites();
        listContainer.innerHTML = docs.map(function (doc) {
            var icon = getDocumentFileIcon(doc);
            var cat = getCategoryTitle(doc.category_id);
            var dateLabel = doc.updated_label || formatDocumentDate(doc.created_at);
            var badge = doc.badge ? '<span class="badge badge-primary">' + escapeHtml(doc.badge) + '</span>' : '';
            var sizeLine = doc.file_url ? formatFileSize(doc.file_size) + ' • ' : '';
            var hasFile = !!doc.file_url;
            return (
                '<div class="card mb-md documents-item" data-doc-id="' + escapeHtml(doc.id) + '">' +
                    '<div class="flex gap-md">' +
                        '<div class="documents-item-icon" aria-hidden="true">' + icon + '</div>' +
                        '<div class="documents-item-body">' +
                            '<div class="flex flex-between mb-sm flex-wrap gap-sm">' +
                                '<div>' +
                                    '<h4>' + escapeHtml(doc.title) + '</h4>' +
                                    '<p class="text-caption">' + escapeHtml(cat) + ' • ' + sizeLine + escapeHtml(dateLabel) + '</p>' +
                                '</div>' +
                                badge +
                            '</div>' +
                            (doc.description ? '<p class="text-secondary mb-md documents-item-desc">' + escapeHtml(doc.description) + '</p>' : '') +
                            '<div class="flex gap-sm flex-wrap">' +
                                '<button type="button" class="btn btn-primary btn-small documents-open-btn" data-id="' + escapeHtml(doc.id) + '"' + (hasFile ? '' : ' disabled') + '>Открыть</button>' +
                                '<button type="button" class="btn btn-secondary btn-small documents-download-btn" data-id="' + escapeHtml(doc.id) + '"' + (hasFile ? '' : ' disabled') + '>Скачать</button>' +
                                '<button type="button" class="btn btn-ghost btn-small documents-share-btn" data-id="' + escapeHtml(doc.id) + '"' + (hasFile ? '' : ' disabled') + '>Поделиться</button>' +
                                renderFavoriteButton(doc) +
                                (doc.file_url && doc.user_email === userEmail ?
                                    '<button type="button" class="btn btn-ghost btn-small documents-delete-btn" data-id="' + escapeHtml(doc.id) + '">Удалить</button>' : '') +
                            '</div>' +
                        '</div>' +
                    '</div>' +
                '</div>'
            );
        }).join('');

        updateQuickFilterButtons();
        bindDocumentActions();
    }

    function findDocumentById(id) {
        return allDocuments.find(function (d) { return d.id === id; });
    }

    function handleFavoriteToggle(favBtn) {
        if (!favBtn) return;
        var id = favBtn.getAttribute('data-id');
        if (!id) return;
        var active = toggleDocumentFavorite(id);
        favBtn.classList.toggle('documents-fav-btn--active', active);
        favBtn.setAttribute('aria-pressed', active ? 'true' : 'false');
        favBtn.title = active ? 'Убрать из избранного' : 'Добавить в избранное';
        var icon = favBtn.querySelector('.documents-fav-icon');
        if (icon) icon.textContent = active ? '★' : '☆';
        if (typeof showNotification === 'function') {
            showNotification(active ? 'Добавлено в избранное' : 'Убрано из избранного', 'success');
        }
        updateQuickFilterButtons();
        if (state.quick === 'favorites') renderDocumentsList();
    }

    function bindDocumentActions() {
        listContainer.querySelectorAll('.documents-open-btn').forEach(function (btn) {
            btn.addEventListener('click', function () {
                var doc = findDocumentById(btn.getAttribute('data-id'));
                if (doc && doc.file_url) window.open(doc.file_url, '_blank', 'noopener,noreferrer');
            });
        });
        listContainer.querySelectorAll('.documents-download-btn').forEach(function (btn) {
            btn.addEventListener('click', function () {
                var doc = findDocumentById(btn.getAttribute('data-id'));
                if (!doc || !doc.file_url) return;
                var a = document.createElement('a');
                a.href = doc.file_url;
                a.download = doc.file_name || doc.title || 'document';
                a.target = '_blank';
                a.rel = 'noopener noreferrer';
                document.body.appendChild(a);
                a.click();
                a.remove();
            });
        });
        listContainer.querySelectorAll('.documents-share-btn').forEach(function (btn) {
            btn.addEventListener('click', function () {
                var doc = findDocumentById(btn.getAttribute('data-id'));
                if (!doc || !doc.file_url) return;
                var url = doc.file_url;
                if (navigator.clipboard && navigator.clipboard.writeText) {
                    navigator.clipboard.writeText(url).then(function () {
                        if (typeof showNotification === 'function') showNotification('Ссылка скопирована', 'success');
                    }).catch(function () {
                        prompt('Ссылка на документ:', url);
                    });
                } else {
                    prompt('Ссылка на документ:', url);
                }
            });
        });
        listContainer.querySelectorAll('.documents-delete-btn').forEach(function (btn) {
            btn.addEventListener('click', function () {
                var doc = findDocumentById(btn.getAttribute('data-id'));
                if (!doc) return;
                if (!confirm('Удалить документ «' + doc.title + '»?')) return;
                btn.disabled = true;
                LeshozDB.deleteDocument(doc).then(function () {
                    if (typeof showNotification === 'function') showNotification('Документ удалён', 'success');
                    return loadDocuments();
                }).catch(function (err) {
                    btn.disabled = false;
                    if (typeof showNotification === 'function') {
                        showNotification((err && err.message) || 'Не удалось удалить', 'error');
                    }
                });
            });
        });
    }

    function loadDocuments() {
        if (typeof LeshozDB === 'undefined' || !LeshozDB.isEnabled()) {
            listContainer.innerHTML = '<p class="text-secondary text-small">Supabase не настроен. Настройте подключение на странице «База данных».</p>';
            return Promise.resolve();
        }
        var cleanup = typeof LeshozDB.cleanupEmptyDocuments === 'function'
            ? LeshozDB.cleanupEmptyDocuments().catch(function () { return false; })
            : Promise.resolve();
        return cleanup.then(function () {
            return Promise.all([
                LeshozDB.fetchDocumentCategories(),
                LeshozDB.fetchDocuments(true),
                LeshozDB.getCurrentEmail()
            ]);
        }).then(function (results) {
            categories = results[0] || [];
            allDocuments = (results[1] || []).filter(hasRealFile);
            userEmail = results[2] || '';
            categoryMap = {};
            categories.forEach(function (c) { categoryMap[c.id] = c; });
            populateCategorySelects();
            renderDocumentsList();
        }).catch(function (err) {
            listContainer.innerHTML = '<p class="text-secondary text-small">Ошибка загрузки: ' + escapeHtml((err && err.message) || 'повторите попытку') + '</p>';
        });
    }

    function updateQuickFilterButtons() {
        if (!quickFilters) return;
        quickFilters.querySelectorAll('[data-quick]').forEach(function (btn) {
            btn.classList.toggle('active-filter', btn.getAttribute('data-quick') === state.quick);
        });
        var favBtn = quickFilters.querySelector('[data-quick="favorites"]');
        if (favBtn) {
            var favCount = getDocumentFavorites().filter(function (id) {
                return allDocuments.some(function (d) { return d.id === id; });
            }).length;
            favBtn.textContent = favCount ? ('⭐ Избранное (' + favCount + ')') : '⭐ Избранное';
        }
    }

    function renderFavoriteButton(doc) {
        var active = isDocumentFavorite(doc.id);
        return (
            '<button type="button" class="btn btn-ghost btn-small documents-fav-btn' +
            (active ? ' documents-fav-btn--active' : '') +
            '" data-id="' + escapeHtml(doc.id) + '" aria-pressed="' + (active ? 'true' : 'false') +
            '" title="' + (active ? 'Убрать из избранного' : 'Добавить в избранное') + '">' +
            '<span class="documents-fav-icon" aria-hidden="true">' + (active ? '★' : '☆') + '</span>' +
            '</button>'
        );
    }

    function openUploadModal() {
        if (typeof LeshozDB === 'undefined' || !LeshozDB.isEnabled()) {
            if (typeof showNotification === 'function') showNotification('Supabase не настроен', 'error');
            return;
        }
        ensureDocumentAuth().then(function () {
            if (uploadForm) uploadForm.reset();
            if (categoryInput && state.categoryId) categoryInput.value = state.categoryId;
            if (uploadModal) {
                uploadModal.style.display = 'flex';
                uploadModal.setAttribute('aria-hidden', 'false');
                document.body.style.overflow = 'hidden';
            }
        }).catch(function (err) {
            if (typeof showNotification === 'function') {
                showNotification('Войдите через login.html (email и пароль), затем загрузите файл', 'error');
            }
            setTimeout(function () {
                window.location.href = 'login.html?return=' + encodeURIComponent(window.location.href);
            }, 1400);
        });
    }

    function closeUploadModal() {
        if (uploadModal) {
            uploadModal.style.display = 'none';
            uploadModal.setAttribute('aria-hidden', 'true');
            document.body.style.overflow = '';
        }
        if (uploadForm) uploadForm.reset();
    }

    if (searchEl) {
        searchEl.addEventListener('input', function () {
            applySearch(searchEl.value);
        });
        searchEl.addEventListener('keydown', function (e) {
            if (e.key === 'Escape') {
                applySearch('');
            }
        });
    }
    var searchClearBtn = document.getElementById('documentsSearchClear');
    if (searchClearBtn) {
        searchClearBtn.addEventListener('click', function () {
            applySearch('');
            if (searchEl) searchEl.focus();
        });
    }
    syncSearchClearButton();
    if (categoryFilterEl) {
        categoryFilterEl.addEventListener('change', function () {
            state.categoryId = categoryFilterEl.value;
            state.quick = 'all';
            updateQuickFilterButtons();
            renderDocumentsList();
        });
    }
    if (sortEl) {
        sortEl.addEventListener('change', function () {
            state.sort = sortEl.value;
            renderDocumentsList();
        });
    }
    if (quickFilters) {
        quickFilters.addEventListener('click', function (e) {
            var btn = e.target.closest('[data-quick]');
            if (!btn) return;
            state.quick = btn.getAttribute('data-quick') || 'all';
            updateQuickFilterButtons();
            renderDocumentsList();
        });
    }

    listContainer.addEventListener('click', function (e) {
        var favBtn = e.target.closest('.documents-fav-btn');
        if (!favBtn || !listContainer.contains(favBtn)) return;
        e.preventDefault();
        e.stopPropagation();
        handleFavoriteToggle(favBtn);
    });

    if (uploadBtn) uploadBtn.addEventListener('click', openUploadModal);
    if (uploadClose) uploadClose.addEventListener('click', closeUploadModal);
    if (uploadCancel) uploadCancel.addEventListener('click', closeUploadModal);
    if (uploadModal) {
        uploadModal.addEventListener('click', function (e) {
            if (e.target === uploadModal) closeUploadModal();
        });
    }
    if (fileInput) {
        fileInput.addEventListener('change', function () {
            var file = fileInput.files && fileInput.files[0];
            if (!file || !titleInput) return;
            if (!titleInput.value.trim()) {
                titleInput.value = file.name.replace(/\.[^.]+$/, '');
            }
            var hint = document.getElementById('documentFileHint');
            if (hint) hint.textContent = file.name + ' • ' + formatFileSize(file.size);
        });
    }
    if (uploadForm) {
        uploadForm.addEventListener('submit', function (e) {
            e.preventDefault();
            var file = fileInput && fileInput.files && fileInput.files[0];
            if (!file) {
                if (typeof showNotification === 'function') showNotification('Выберите файл', 'error');
                return;
            }
            if (file.size > 20 * 1024 * 1024) {
                if (typeof showNotification === 'function') showNotification('Файл больше 20 МБ', 'error');
                return;
            }
            var submitBtn = document.getElementById('uploadDocumentSubmit');
            if (submitBtn) {
                submitBtn.disabled = true;
                submitBtn.textContent = 'Загрузка…';
            }
            LeshozDB.uploadDocument(file, {
                title: titleInput ? titleInput.value.trim() : '',
                categoryId: categoryInput ? categoryInput.value : 'regulations',
                description: document.getElementById('documentDescriptionInput') ?
                    document.getElementById('documentDescriptionInput').value.trim() : '',
                badge: document.getElementById('documentBadgeInput') ?
                    document.getElementById('documentBadgeInput').value : '',
                email: userEmail,
                password: getStoredPasswordForEmail(userEmail)
            }).then(function (saved) {
                if (saved) allDocuments.unshift(saved);
                if (typeof showNotification === 'function') showNotification('Документ загружен', 'success');
                closeUploadModal();
                renderDocumentsList();
            }).catch(function (err) {
                if (typeof showNotification === 'function') {
                    showNotification((err && err.message) || 'Ошибка загрузки', 'error');
                }
            }).finally(function () {
                if (submitBtn) {
                    submitBtn.disabled = false;
                    submitBtn.textContent = 'Загрузить';
                }
            });
        });
    }

    loadDocuments();
}

function renderKnowledgeArticlesFromDb() {
    var container = document.getElementById('kbArticlesList');
    if (!container) return;
    LeshozDB.fetchKnowledgeArticles().then(function(articles) {
        if (!articles.length) return;
        container.innerHTML = articles.map(function(a) {
            var popular = a.popular ? '<span class="badge badge-primary">Популярное</span>' : '';
            var link = a.external_url
                ? '<a href="' + escapeHtml(a.external_url) + '" class="btn btn-primary btn-small" target="_blank" rel="noopener noreferrer">Открыть</a>'
                : '<button type="button" class="btn btn-primary btn-small">Открыть</button>';
            return '<div class="card mb-md"><div class="flex flex-between mb-sm"><div><h3>' + escapeHtml(a.title) + '</h3>' +
                '<p class="text-caption">' + escapeHtml(a.category_id || '') + ' • ' + escapeHtml(a.updated_label || '') + '</p></div>' + popular + '</div>' +
                '<p class="text-secondary mb-md">' + escapeHtml(a.excerpt || '') + '</p>' +
                '<div class="flex gap-sm">' + link +
                '<span class="text-caption" style="margin-left:auto;align-self:center;">👁️ ' + (a.views || 0) + ' просмотров</span></div></div>';
        }).join('');
    }).catch(function() {});
}

function escapeHtml(str) {
    if (str == null) return '';
    return String(str)
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;');
}

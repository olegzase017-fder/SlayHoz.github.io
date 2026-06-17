// ============================================================
// ЛесХоз — клиент Supabase (реестры, формы, авторизация)
// ============================================================

(function (global) {
  'use strict';

  var client = null;
  var ready = false;

  var ANON_KEY_STORAGE = 'leshoz_supabase_anon_key';

  function resolveAnonKey(base) {
    var key = (base.anonKey || '').trim();
    if (key && key.indexOf('ВАШ_') === -1 && key.length > 20) return key;
    try {
      var stored = localStorage.getItem(ANON_KEY_STORAGE);
      if (stored && stored.length > 20) return stored;
    } catch (e) {}
    return '';
  }

  function cfg() {
    var base = Object.assign({}, global.SUPABASE_CONFIG || {});
    var key = resolveAnonKey(base);
    if (key) base.anonKey = key;
    return base;
  }

  function isConfigured() {
    var c = cfg();
    var hasCreds = !!(c.url && c.anonKey && c.url.indexOf('ВАШ_ПРОЕКТ') === -1);
    return hasCreds && c.enabled !== false;
  }

  function getClient() {
    if (!isConfigured()) return null;
    if (!client && global.supabase) {
      client = global.supabase.createClient(cfg().url, cfg().anonKey, {
        auth: {
          persistSession: true,
          autoRefreshToken: true,
          detectSessionInUrl: true
        }
      });
    }
    return client;
  }

  function resetClient() {
    client = null;
    ready = false;
  }

  function sanitizeStorageFileName(fileName) {
    var name = String(fileName || 'document');
    var dot = name.lastIndexOf('.');
    var ext = dot >= 0 ? name.slice(dot + 1).toLowerCase().replace(/[^a-z0-9]/g, '') : '';
    var base = dot >= 0 ? name.slice(0, dot) : name;
    var ascii = base
      .replace(/[^a-zA-Z0-9._-]+/g, '_')
      .replace(/_+/g, '_')
      .replace(/^_|_$/g, '');
    if (!ascii) ascii = 'document';
    if (ascii.length > 64) ascii = ascii.slice(0, 64);
    return ext ? ascii + '.' + ext : ascii;
  }

  function guessDocumentMimeType(fileName, fallbackType) {
    if (fallbackType) return fallbackType;
    var ext = String(fileName || '').split('.').pop().toLowerCase();
    var map = {
      pdf: 'application/pdf',
      doc: 'application/msword',
      docx: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
      xls: 'application/vnd.ms-excel',
      xlsx: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
      ppt: 'application/vnd.ms-powerpoint',
      pptx: 'application/vnd.openxmlformats-officedocument.presentationml.presentation',
      txt: 'text/plain',
      csv: 'text/csv',
      zip: 'application/zip',
      jpg: 'image/jpeg',
      jpeg: 'image/jpeg',
      png: 'image/png',
      webp: 'image/webp'
    };
    return map[ext] || 'application/octet-stream';
  }

  function storageErrorMessage(err) {
    var msg = ((err && err.message) || '').toLowerCase();
    if (msg.indexOf('bucket') >= 0 || msg.indexOf('not found') >= 0) {
      return 'Хранилище documents не настроено. Выполните 013_documents_storage.sql и 014_documents_cleanup.sql в Supabase.';
    }
    if (msg.indexOf('mime') >= 0 || msg.indexOf('type') >= 0) {
      return 'Тип файла не поддерживается. Выполните 014_documents_cleanup.sql в Supabase.';
    }
    if (msg.indexOf('invalid key') >= 0) {
      return 'Имя файла содержит недопустимые символы. Попробуйте снова — имя будет сохранено автоматически.';
    }
    if (msg.indexOf('row-level security') >= 0 || msg.indexOf('policy') >= 0) {
      return 'Нет доступа к загрузке. Выйдите и войдите снова через login.html.';
    }
    return (err && err.message) || 'Ошибка загрузки файла';
  }

  function toCamelEmployee(row) {
    return {
      id: row.id,
      firstName: row.first_name,
      lastName: row.last_name,
      middleName: row.middle_name || '',
      position: row.position,
      department: row.department,
      email: row.email,
      phone: row.phone || '',
      status: row.status,
      statusClass: row.status_class,
      hireDate: row.hire_date || '',
      site: row.site || '',
      bio: row.bio || '',
      photoUrl: row.photo_url || ''
    };
  }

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

  function buildReportMetricsSummary(metrics) {
    if (!metrics || typeof metrics !== 'object') return '';
    var labels = {
      rawMaterial: 'Сырьё',
      timberHarvested: 'Заготовка',
      processedTimber: 'Переработка',
      saplingsPlanted: 'Саженцы',
      reforestationArea: 'Лесовосстановление',
      areaProcessed: 'Площадь',
      fuelConsumption: 'Топливо',
      equipmentHours: 'Техника',
      tripsCount: 'Рейсы',
      wasteVolume: 'Отходы',
      personnelCount: 'Персонал',
      inventoryUnits: 'Инвентаризация'
    };
    return Object.keys(metrics).map(function (key) {
      var val = metrics[key];
      if (val === '' || val == null) return '';
      return (labels[key] || key) + ': ' + val;
    }).filter(Boolean).join(' • ');
  }

  function buildSubmissionRow(formData, formType) {
    var d = formData || {};
    var type = formType || 'order';
    var row = {
      form_type: type,
      payload: d,
      title: null,
      applicant_name: null,
      email: null,
      phone: null,
      department: null,
      description: null
    };

    if (type === 'employee' || d.addEmail || d.addFirstName || d.addLastName) {
      row.form_type = 'employee';
      row.applicant_name = [d.addLastName, d.addFirstName, d.addMiddleName].filter(Boolean).join(' ').trim()
        || [d.lastName, d.firstName, d.middleName].filter(Boolean).join(' ').trim();
      row.email = d.addEmail || d.email || null;
      row.phone = d.addPhone || d.phone || null;
      row.department = d.addDepartment || d.department || null;
      row.title = 'Добавление сотрудника';
      row.payload = {
        first_name: d.addFirstName || d.firstName || '',
        last_name: d.addLastName || d.lastName || '',
        middle_name: d.addMiddleName || d.middleName || '',
        position: d.addPosition || d.position || '',
        department: row.department || '',
        email: row.email || '',
        phone: row.phone || '',
        photo_url: d.addPhotoUrl || d.photoUrl || ''
      };
      return row;
    }

    if (type === 'user' || d.regName || d.regSurname) {
      row.form_type = 'user';
      row.applicant_name = [d.regSurname, d.regName].filter(Boolean).join(' ').trim();
      row.email = d.email || null;
      row.department = d.regDepartment || d.department || null;
      row.title = 'Регистрация пользователя';
      return row;
    }

    if (type === 'report' || d.reportPeriod) {
      var reportPeriodLabels = {
        week: 'За неделю',
        month: 'За месяц',
        quarter: 'За квартал',
        year: 'За год'
      };
      var reportTypeLabels = {
        operational: 'Операционный',
        analytical: 'Аналитический',
        financial: 'Финансовый'
      };
      row.form_type = 'report';
      row.email = d.email || null;
      var periodTitle = d.reportMonth
        ? formatReportMonthLabel(d.reportMonth)
        : (reportPeriodLabels[d.reportPeriod] || d.reportPeriod || 'период');
      row.title = (reportTypeLabels[d.reportDataType] || 'Отчёт') + ' — ' + periodTitle;
      row.department = d.reportDepartment || null;
      var metricsSummary = buildReportMetricsSummary(d.metrics);
      var photosCount = Array.isArray(d.photos) ? d.photos.length : 0;
      row.description = [
        reportTypeLabels[d.reportDataType],
        d.reportMonth ? formatReportMonthLabel(d.reportMonth) : reportPeriodLabels[d.reportPeriod],
        d.reportDepartment,
        metricsSummary,
        photosCount ? ('📷 ' + photosCount + ' фото') : '',
        d.reportNote
      ].filter(Boolean).join(' • ') || null;
      row.payload = Object.assign({}, d, {
        formKind: 'report',
        title: row.title,
        email: row.email,
        description: row.description,
        status: d.status || 'published',
        metrics: d.metrics || {},
        photos: Array.isArray(d.photos) ? d.photos : [],
        reportMonth: d.reportMonth || '',
        reportNote: d.reportNote || ''
      });
      return row;
    }

    if (type === 'schedule' || d.requestReason || d.requestType) {
      var scheduleTypeLabels = {
        swap: 'Замена смены',
        cancel: 'Отмена смены',
        change: 'Изменение времени',
        other: 'Другое'
      };
      row.form_type = 'schedule';
      row.email = d.email || null;
      row.title = scheduleTypeLabels[d.requestType] || 'Запрос изменения графика';
      if (d.selectedDateLabel || d.selectedDate) {
        row.title += ' — ' + (d.selectedDateLabel || d.selectedDate);
      }
      row.description = d.requestReason || d.requestType || null;
      row.payload = Object.assign({}, d, {
        formKind: 'schedule',
        title: row.title,
        email: row.email,
        description: row.description
      });
      return row;
    }

    row.title = d.title || d.reportTitle || d.subject || 'Заявка';
    row.email = d.email || null;
    row.description = d.description || d.comment || null;
    return row;
  }

  function toDbEmployee(item) {
    return {
      id: item.id,
      first_name: item.firstName,
      last_name: item.lastName,
      middle_name: item.middleName || null,
      position: item.position,
      department: item.department,
      email: item.email,
      phone: item.phone || null,
      status: item.status || 'В офисе',
      status_class: item.statusClass || 'badge-primary',
      hire_date: item.hireDate || null,
      site: item.site || null,
      bio: item.bio || null,
      photo_url: item.photoUrl || null
    };
  }

  function toCamelEquipment(row) {
    return {
      id: row.id,
      name: row.name,
      category: row.category,
      model: row.model || '',
      location: row.location || '',
      responsible: row.responsible || '',
      status: row.status,
      statusLabel: row.status_label || '',
      acquired: row.acquired || '',
      maintenance: row.maintenance || '',
      description: row.description || '',
      photoUrl: row.photo_url || ''
    };
  }

  function toDbEquipment(item) {
    return {
      id: item.id,
      name: item.name,
      category: item.category,
      model: item.model || null,
      location: item.location || null,
      responsible: item.responsible || null,
      status: item.status,
      status_label: item.statusLabel || null,
      acquired: item.acquired || null,
      maintenance: item.maintenance || null,
      description: item.description || null,
      photo_url: item.photoUrl || null
    };
  }

  function toCamelPlot(row) {
    return {
      id: row.id,
      name: row.name,
      cadastre: row.cadastre || '',
      area: Number(row.area),
      forestType: row.forest_type,
      district: row.district || '',
      responsible: row.responsible || '',
      state: row.state,
      lastInspection: row.last_inspection || '',
      density: row.density || '',
      coords: row.coords || '',
      description: row.description || '',
      restorationPct: row.restoration_pct || 0,
      saplings: row.saplings || 0,
      photoUrl: row.photo_url || ''
    };
  }

  function toDbPlot(item) {
    return {
      id: item.id,
      name: item.name,
      cadastre: item.cadastre || null,
      area: item.area,
      forest_type: item.forestType,
      district: item.district || null,
      responsible: item.responsible || null,
      state: item.state,
      last_inspection: item.lastInspection || null,
      density: item.density || null,
      coords: item.coords || null,
      description: item.description || null,
      restoration_pct: item.restorationPct || 0,
      saplings: item.saplings || 0,
      photo_url: item.photoUrl || null
    };
  }

  function toCamelProject(row) {
    return {
      id: row.id,
      name: row.name,
      shortName: row.short_name || '',
      direction: row.direction,
      dates: row.dates || '',
      leader: row.leader || '',
      team: row.team || 0,
      status: row.status,
      progress: row.progress || 0,
      zone: row.zone || '',
      budget: row.budget || '',
      featured: !!row.featured,
      description: row.description || '',
      photoUrl: row.photo_url || ''
    };
  }

  function toDbProject(item) {
    return {
      id: item.id,
      name: item.name,
      short_name: item.shortName || null,
      direction: item.direction,
      dates: item.dates || null,
      leader: item.leader || null,
      team: item.team || 0,
      status: item.status,
      progress: item.progress || 0,
      zone: item.zone || null,
      budget: item.budget || null,
      featured: !!item.featured,
      description: item.description || null,
      photo_url: item.photoUrl || null
    };
  }

  var DEPARTMENT_CODES = {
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

  var DEPARTMENT_BADGES = {
    forestry: 'Лесное хозяйство',
    ecology: 'Экология',
    reforestation: 'Лесовосстановление',
    safety: 'Техника безопасности',
    administration: 'Администрация'
  };

  function normalizeDepartmentCode(value) {
    if (!value) return null;
    var key = String(value).trim().toLowerCase();
    if (DEPARTMENT_CODES[key]) return DEPARTMENT_CODES[key];
    if (DEPARTMENT_BADGES[key]) return key;
    return null;
  }

  function departmentBadgeFromCode(code) {
    return DEPARTMENT_BADGES[code] || code || '';
  }

  function safeAvatarForDb(avatar) {
    if (!avatar) return null;
    if (String(avatar).indexOf('data:') === 0) return null;
    if (String(avatar).length > 2000) return null;
    return avatar;
  }

  function emptyToNull(value) {
    if (value == null) return null;
    var s = String(value).trim();
    return s === '' ? null : s;
  }

  function profileFromRow(row, user) {
    if (!row) return profileFromAuthUser(user, {});
    var dept = row.department || '';
    return {
      email: row.email || (user && user.email) || '',
      firstName: row.first_name || '',
      lastName: row.last_name || '',
      middleName: row.middle_name || '',
      position: row.position || 'Сотрудник',
      department: dept,
      departmentBadge: row.department_badge || departmentBadgeFromCode(dept),
      phone: row.phone || '',
      workPhone: row.work_phone || '',
      address: row.address || '',
      birthDate: row.birth_date || '',
      hireDate: row.hire_date || '',
      experience: row.experience || '',
      employeeNumber: row.employee_number || '',
      site: row.site || '',
      messenger: row.messenger || '',
      emergencyContact: row.emergency_contact || '',
      snils: row.snils || '',
      avatar: row.avatar_url || null
    };
  }

  function profileToDbRow(userData, userId, email) {
    var dept = normalizeDepartmentCode(userData.department || userData.departmentBadge);
    return {
      id: userId,
      email: emptyToNull(userData.email) || email || '',
      first_name: userData.firstName || '',
      last_name: userData.lastName || '',
      middle_name: emptyToNull(userData.middleName),
      position: emptyToNull(userData.position) || 'Сотрудник',
      department: dept,
      department_badge: emptyToNull(userData.departmentBadge) || departmentBadgeFromCode(dept),
      phone: emptyToNull(userData.phone),
      work_phone: emptyToNull(userData.workPhone),
      address: emptyToNull(userData.address),
      birth_date: emptyToNull(userData.birthDate),
      hire_date: emptyToNull(userData.hireDate),
      experience: emptyToNull(userData.experience),
      employee_number: emptyToNull(userData.employeeNumber),
      site: emptyToNull(userData.site),
      messenger: emptyToNull(userData.messenger),
      emergency_contact: emptyToNull(userData.emergencyContact),
      snils: emptyToNull(userData.snils),
      avatar_url: safeAvatarForDb(userData.avatar)
    };
  }

  function authMetaFromProfile(userData) {
    return {
      first_name: userData.firstName || '',
      last_name: userData.lastName || '',
      middle_name: userData.middleName || '',
      position: userData.position || '',
      department: normalizeDepartmentCode(userData.department || userData.departmentBadge) || '',
      department_badge: userData.departmentBadge || '',
      phone: userData.phone || '',
      work_phone: userData.workPhone || '',
      address: userData.address || '',
      birth_date: userData.birthDate || '',
      hire_date: userData.hireDate || '',
      experience: userData.experience || '',
      employee_number: userData.employeeNumber || '',
      site: userData.site || '',
      messenger: userData.messenger || '',
      emergency_contact: userData.emergencyContact || '',
      snils: userData.snils || '',
      avatar_url: safeAvatarForDb(userData.avatar) || ''
    };
  }

  function isMissingProfilesTable(err) {
    if (!err) return false;
    var code = err.code || '';
    var msg = (err.message || '').toLowerCase();
    return code === '42P01' || code === 'PGRST205' || code === 'PGRST204' ||
      (msg.indexOf('profiles') >= 0 && (msg.indexOf('schema cache') >= 0 || msg.indexOf('relation') >= 0));
  }

  function withTimeout(promise, ms, message) {
    return Promise.race([
      promise,
      new Promise(function (_, reject) {
        setTimeout(function () {
          reject(new Error(message || 'Таймаут подключения к Supabase'));
        }, ms || 12000);
      })
    ]);
  }

  function sessionFromAuthResult(res) {
    if (res.error) throw res.error;
    if (res.data && res.data.session) return res.data.session;
    throw new Error('Нет активной сессии Supabase. Подтвердите email или войдите снова.');
  }

  function syncAuthMetaInternal(userData) {
    var sb = getClient();
    if (!sb) return Promise.resolve(false);
    return sb.auth.updateUser({ data: authMetaFromProfile(userData) }).then(function (res) {
      return !res.error;
    }).catch(function () { return false; });
  }

  function fetchProfileRow(sb, userId) {
    return sb.from('profiles').select('*').eq('id', userId).maybeSingle()
      .then(function (res) {
        if (res.error) {
          if (isMissingProfilesTable(res.error)) return null;
          throw res.error;
        }
        return res.data || null;
      });
  }

  function profileFromAuthUser(user, extra) {
    var md = (user && user.user_metadata) || {};
    var data = extra || {};
    return {
      email: (user && user.email) || data.email || '',
      firstName: data.firstName || md.first_name || '',
      lastName: data.lastName || md.last_name || '',
      middleName: data.middleName || md.middle_name || '',
      position: data.position || md.position || 'Сотрудник',
      department: data.department || md.department || '',
      departmentBadge: data.departmentBadge || md.department_badge || '',
      phone: data.phone || md.phone || '',
      workPhone: data.workPhone || md.work_phone || '',
      address: data.address || md.address || '',
      birthDate: data.birthDate || md.birth_date || '',
      hireDate: data.hireDate || md.hire_date || '',
      experience: data.experience || md.experience || '',
      employeeNumber: data.employeeNumber || md.employee_number || '',
      site: data.site || md.site || '',
      messenger: data.messenger || md.messenger || '',
      emergencyContact: data.emergencyContact || md.emergency_contact || '',
      snils: data.snils || md.snils || '',
      avatar: data.avatar || md.avatar_url || null
    };
  }

  var LeshozDB = {
    isEnabled: isConfigured,

    setAnonKey: function (key) {
      var trimmed = (key || '').trim();
      if (!trimmed) return false;
      try {
        localStorage.setItem(ANON_KEY_STORAGE, trimmed);
      } catch (e) {
        return false;
      }
      if (global.SUPABASE_CONFIG) global.SUPABASE_CONFIG.anonKey = trimmed;
      resetClient();
      return true;
    },

    init: function () {
      ready = !!getClient();
      return ready;
    },

    reinit: function () {
      resetClient();
      return this.init();
    },

    initSession: function () {
      var sb = getClient();
      if (!sb) return Promise.resolve(null);
      return sb.auth.getSession().then(function (result) {
        return result.data.session;
      });
    },

    onAuthStateChange: function (callback) {
      var sb = getClient();
      if (!sb) return function () {};
      return sb.auth.onAuthStateChange(function (event, session) {
        callback(event, session);
      });
    },

    signUp: function (email, password, meta) {
      var sb = getClient();
      if (!sb) return Promise.reject(new Error('Supabase не настроен'));
      var profileMeta = meta || {};
      return sb.auth.signUp({
        email: email,
        password: password,
        options: {
          data: {
            first_name: profileMeta.firstName || '',
            last_name: profileMeta.lastName || '',
            department: profileMeta.department || ''
          }
        }
      });
    },

    signIn: function (email, password) {
      var sb = getClient();
      if (!sb) return Promise.reject(new Error('Supabase не настроен'));
      return withTimeout(
        sb.auth.signInWithPassword({ email: email, password: password }),
        15000,
        'Таймаут входа в Supabase'
      );
    },

    hasActiveSession: function () {
      var sb = getClient();
      if (!sb) return Promise.resolve(false);
      return withTimeout(sb.auth.getSession(), 8000, 'Таймаут Supabase').then(function (result) {
        return !!(result.data.session && result.data.session.user);
      }).catch(function () { return false; });
    },

    signOut: function () {
      var sb = getClient();
      if (!sb) return Promise.resolve();
      return sb.auth.signOut();
    },

    getUserId: function () {
      var sb = getClient();
      if (!sb) return Promise.resolve(null);
      return sb.auth.getUser().then(function (result) {
        return result.data.user ? result.data.user.id : null;
      });
    },

    ensureProfile: function (meta) {
      var sb = getClient();
      if (!sb) return Promise.resolve(null);
      return sb.auth.getUser().then(function (result) {
        var user = result.data.user;
        if (!user) return null;
        return fetchProfileRow(sb, user.id).then(function (row) {
          if (row) return profileFromRow(row, user);
          return profileFromAuthUser(user, meta || {});
        });
      });
    },

    fetchProfile: function () {
      return this.ensureProfile();
    },

    ensureAuthenticated: function (email, password, meta, allowSignUp) {
      var sb = getClient();
      if (!sb) return Promise.reject(new Error('Supabase не настроен'));
      var userMeta = authMetaFromProfile(meta || {});

      return withTimeout(sb.auth.getSession(), 8000, 'Таймаут Supabase').then(function (result) {
        if (result.data.session && result.data.session.user) {
          return result.data.session;
        }
        if (!email || !password) {
          throw new Error('Не авторизован в Supabase. Выйдите и войдите снова.');
        }
        return withTimeout(
          sb.auth.signInWithPassword({ email: email, password: password }),
          15000,
          'Таймаут входа в Supabase'
        ).then(sessionFromAuthResult).catch(function (signInErr) {
            if (!allowSignUp) throw signInErr;
            var msg = ((signInErr && signInErr.message) || '').toLowerCase();
            var canTrySignUp = msg.indexOf('invalid') >= 0 ||
              msg.indexOf('credentials') >= 0 ||
              msg.indexOf('not found') >= 0;
            if (!canTrySignUp) throw signInErr;
            return sb.auth.signUp({
              email: email,
              password: password,
              options: { data: userMeta }
            }).then(function (signUpRes) {
              if (signUpRes.error) throw signUpRes.error;
              if (signUpRes.data.session) return signUpRes.data.session;
              if (signUpRes.data.user) {
                throw new Error(
                  'Аккаунт создан. Подтвердите email (письмо от Supabase) или отключите подтверждение в Supabase → Authentication → Providers → Email.'
                );
              }
              throw new Error('Не удалось создать аккаунт в Supabase');
            });
          });
      });
    },

    syncAuthMeta: function (userData) {
      return syncAuthMetaInternal(userData);
    },

    checkProfileSyncStatus: function (email, password) {
      var sb = getClient();
      var status = {
        ok: false,
        protocol: (global.location && global.location.protocol) || '',
        supabase: isConfigured(),
        session: false,
        profilesTable: false,
        canSave: false,
        userId: null,
        message: ''
      };

      if (status.protocol === 'file:') {
        status.message = 'Сайт открыт неправильно (file://). Запустите ЗАПУСК.bat и откройте http://localhost:3000';
        return Promise.resolve(status);
      }
      if (!status.supabase) {
        status.message = 'Supabase не настроен (supabase-config.js)';
        return Promise.resolve(status);
      }

      return withTimeout(
        this.ensureAuthenticated(email, password, null, false).then(function (session) {
          status.session = true;
          status.userId = session.user.id;
          return withTimeout(fetchProfileRow(sb, session.user.id), 8000, 'Таймаут чтения profiles');
        }).then(function (row) {
          status.profilesTable = true;
          status.canSave = true;
          status.ok = true;
          status.message = row ? 'Готово к сохранению в таблицу profiles' : 'Готово (строка профиля создастся при сохранении)';
          return status;
        }),
        20000,
        'Таймаут проверки подключения к Supabase'
      ).catch(function (err) {
        var msg = (err && err.message) || String(err);
        if (isMissingProfilesTable(err)) {
          status.message = 'Таблица profiles не найдена. Выполните 009_restore_profiles.sql в Supabase SQL Editor.';
        } else if (msg.indexOf('Не авторизован') >= 0 || msg.indexOf('войдите') >= 0) {
          status.message = 'Нет сессии Supabase. Выйдите и войдите на login.html с email и паролем.';
        } else if (msg.indexOf('Подтвердите email') >= 0) {
          status.message = msg;
        } else if (msg.indexOf('Invalid API key') >= 0 || msg.indexOf('api key') >= 0) {
          status.message = 'Неверный anon key в supabase-config.js';
        } else {
          status.message = msg;
        }
        return status;
      });
    },

    updateProfile: function (userData, credentials) {
      var sb = getClient();
      if (!sb) return Promise.reject(new Error('Supabase не настроен'));
      var creds = credentials || {};
      var saveChain = this.ensureAuthenticated(
        creds.email || userData.email,
        creds.password,
        userData,
        true
      ).then(function (session) {
        var user = session.user;
        var row = profileToDbRow(userData, user.id, user.email || userData.email);
        return withTimeout(
          sb.from('profiles').upsert(row, { onConflict: 'id' }).select('id').maybeSingle(),
          15000,
          'Таймаут сохранения в таблицу profiles'
        ).then(function (res) {
            if (res.error) {
              if (isMissingProfilesTable(res.error)) {
                return withTimeout(syncAuthMetaInternal(userData), 8000, 'Таймаут Auth metadata').then(function (ok) {
                  if (!ok) throw new Error('Таблица profiles не найдена и не удалось сохранить в Auth. Выполните 009_restore_profiles.sql');
                  return { savedTo: 'auth' };
                });
              }
              var detail = res.error.message || res.error.code || 'ошибка profiles';
              throw new Error(detail);
            }
            return withTimeout(syncAuthMetaInternal(userData), 8000, 'Таймаут Auth metadata')
              .catch(function () { return false; })
              .then(function () {
                return { savedTo: 'profiles', id: res.data && res.data.id };
              });
          });
      });
      return withTimeout(saveChain, 25000, 'Таймаут сохранения профиля');
    },

    uploadAvatar: function (file) {
      var sb = getClient();
      if (!sb) return Promise.reject(new Error('Supabase не настроен'));
      if (!file) return Promise.reject(new Error('Файл не выбран'));
      return withTimeout(sb.auth.getSession(), 8000, 'Таймаут Supabase').then(function (result) {
        var session = result.data.session;
        if (!session || !session.user) {
          throw new Error('Не авторизован в Supabase. Войдите снова.');
        }
        var userId = session.user.id;
        var ext = 'jpg';
        if (file.type === 'image/png') ext = 'png';
        else if (file.type === 'image/webp') ext = 'webp';
        else if (file.type === 'image/gif') ext = 'gif';
        var path = userId + '/avatar.' + ext;
        return withTimeout(
          sb.storage.from('avatars').upload(path, file, {
            upsert: true,
            contentType: file.type || 'image/jpeg',
            cacheControl: '3600'
          }),
          20000,
          'Таймаут загрузки фото'
        ).then(function (res) {
          if (res.error) {
            var msg = (res.error.message || '').toLowerCase();
            if (msg.indexOf('bucket') >= 0 || msg.indexOf('not found') >= 0) {
              throw new Error('Хранилище avatars не настроено. Выполните 011_avatars_storage.sql в Supabase.');
            }
            throw res.error;
          }
          var pub = sb.storage.from('avatars').getPublicUrl(path);
          return pub.data.publicUrl + '?v=' + Date.now();
        });
      });
    },

    fetchEmployees: function () {
      var sb = getClient();
      if (!sb) return Promise.reject(new Error('Supabase не настроен'));
      return sb.from('employees').select('*').order('last_name')
        .then(function (res) {
          if (res.error) throw res.error;
          return (res.data || []).map(toCamelEmployee);
        });
    },

    saveEmployees: function (list) {
      var sb = getClient();
      if (!sb) return Promise.reject(new Error('Supabase не настроен'));
      return sb.from('employees').upsert(list.map(toDbEmployee), { onConflict: 'id' })
        .then(function (res) { if (res.error) throw res.error; return true; });
    },

    saveEmployee: function (item) {
      return this.saveEmployees([item]);
    },

    fetchEquipment: function () {
      var sb = getClient();
      if (!sb) return Promise.reject(new Error('Supabase не настроен'));
      return sb.from('equipment').select('*').order('name')
        .then(function (res) {
          if (res.error) throw res.error;
          return (res.data || []).map(toCamelEquipment);
        });
    },

    saveEquipment: function (list) {
      var sb = getClient();
      if (!sb) return Promise.reject(new Error('Supabase не настроен'));
      return sb.from('equipment').upsert(list.map(toDbEquipment), { onConflict: 'id' })
        .then(function (res) { if (res.error) throw res.error; return true; });
    },

    fetchPlots: function () {
      var sb = getClient();
      if (!sb) return Promise.reject(new Error('Supabase не настроен'));
      return sb.from('plots').select('*').order('name')
        .then(function (res) {
          if (res.error) throw res.error;
          return (res.data || []).map(toCamelPlot);
        });
    },

    savePlots: function (list) {
      var sb = getClient();
      if (!sb) return Promise.reject(new Error('Supabase не настроен'));
      return sb.from('plots').upsert(list.map(toDbPlot), { onConflict: 'id' })
        .then(function (res) { if (res.error) throw res.error; return true; });
    },

    fetchProjects: function () {
      var sb = getClient();
      if (!sb) return Promise.reject(new Error('Supabase не настроен'));
      return sb.from('projects').select('*').order('id', { ascending: false })
        .then(function (res) {
          if (res.error) throw res.error;
          return (res.data || []).map(toCamelProject);
        });
    },

    saveProjects: function (list) {
      var sb = getClient();
      if (!sb) return Promise.reject(new Error('Supabase не настроен'));
      return sb.from('projects').upsert(list.map(toDbProject), { onConflict: 'id' })
        .then(function (res) { if (res.error) throw res.error; return true; });
    },

    submitForm: function (formData, formType) {
      var sb = getClient();
      if (!sb) return Promise.reject(new Error('Supabase не настроен'));
      var row = buildSubmissionRow(formData, formType);
      var payload = Object.assign({}, row.payload || formData || {});
      if (!payload.formKind) payload.formKind = row.form_type;
      if (row.title && !payload.title) payload.title = row.title;
      if (row.email && !payload.email) payload.email = row.email;
      if (row.description && !payload.description) payload.description = row.description;
      if (row.applicant_name && !payload.applicant_name) payload.applicant_name = row.applicant_name;

      function insertAs(formTypeValue) {
        return sb.from('submissions').insert({
          form_type: formTypeValue,
          payload: payload
        }).select('id').maybeSingle();
      }

      function isEnumError(err) {
        if (!err) return false;
        var code = err.code || '';
        var msg = err.message || '';
        return code === '22P02' || msg.indexOf('enum form_type') >= 0;
      }

      return insertAs(row.form_type).then(function (res) {
        if (res.error) throw res.error;
        return { success: true, id: res.data && res.data.id };
      }).catch(function (err) {
        if (!isEnumError(err)) return Promise.reject(err);
        payload.formKind = row.form_type;
        return insertAs('order').then(function (res) {
          if (res.error) throw res.error;
          return { success: true, id: res.data && res.data.id, usedFallbackType: true };
        });
      });
    },

    isScheduleSubmission: function (row) {
      if (!row) return false;
      if (row.form_type === 'schedule') return true;
      var p = row.payload || {};
      return p.formKind === 'schedule' || !!(p.requestType && (p.requestReason || p.selectedDate));
    },

    getSubmissionEmail: function (row) {
      if (!row) return '';
      return row.email || (row.payload && row.payload.email) || '';
    },

    isReportSubmission: function (row) {
      if (!row) return false;
      if (row.form_type === 'report') return true;
      var p = row.payload || {};
      return p.formKind === 'report' || !!(p.reportPeriod && p.reportDataType);
    },

    normalizeReportRow: function (row) {
      var p = row.payload || {};
      var periodLabels = {
        week: 'За неделю',
        month: 'За месяц',
        quarter: 'За квартал',
        year: 'За год'
      };
      var typeLabels = {
        operational: 'Операционный',
        analytical: 'Аналитический',
        financial: 'Финансовый'
      };
      var deptLabels = {
        all: 'Все отделы',
        forest: 'Лесное хозяйство',
        ecology: 'Экология',
        admin: 'Администрация',
        tech: 'Технический отдел'
      };
      var category = p.reportDataType || 'operational';
      var period = p.reportPeriod || '';
      var title = row.title || p.title ||
        ((typeLabels[category] || 'Отчёт') + ' — ' + (p.reportMonth ? formatReportMonthLabel(p.reportMonth) : (periodLabels[period] || period || 'период')));
      return {
        id: row.id,
        title: title,
        category: category,
        period: period,
        periodLabel: p.reportMonth ? formatReportMonthLabel(p.reportMonth) : (periodLabels[period] || period || '—'),
        typeLabel: typeLabels[category] || category,
        department: p.reportDepartment || row.department || '',
        departmentLabel: deptLabels[p.reportDepartment] || p.reportDepartment || '—',
        status: p.status || 'published',
        description: row.description || p.description || '',
        created_at: row.submitted_at,
        importance: category === 'financial' ? 3 : (category === 'analytical' ? 2 : 1),
        metrics: p.metrics || {},
        photos: Array.isArray(p.photos) ? p.photos : [],
        reportMonth: p.reportMonth || '',
        reportNote: p.reportNote || '',
        payload: p
      };
    },

    fetchReports: function () {
      var self = this;
      return this.fetchSubmissions().then(function (rows) {
        return (rows || [])
          .filter(function (row) { return self.isReportSubmission(row); })
          .map(function (row) { return self.normalizeReportRow(row); });
      });
    },

    fetchSubmissions: function () {
      var sb = getClient();
      if (!sb) return Promise.reject(new Error('Supabase не настроен'));
      return sb.from('submissions').select('*').order('submitted_at', { ascending: false })
        .then(function (res) { if (res.error) throw res.error; return res.data || []; });
    },

    fetchCourses: function () {
      var sb = getClient();
      if (!sb) return Promise.reject(new Error('Supabase не настроен'));
      return sb.from('courses').select('*').order('sort_order')
        .then(function (res) { if (res.error) throw res.error; return res.data || []; });
    },

    fetchCourse: function (id) {
      var sb = getClient();
      if (!sb) return Promise.reject(new Error('Supabase не настроен'));
      return sb.from('courses').select('*').eq('id', id).maybeSingle()
        .then(function (res) { if (res.error) throw res.error; return res.data; });
    },

    fetchKnowledgeCategories: function () {
      var sb = getClient();
      if (!sb) return Promise.reject(new Error('Supabase не настроен'));
      return sb.from('knowledge_categories').select('*').order('sort_order')
        .then(function (res) { if (res.error) throw res.error; return res.data || []; });
    },

    fetchKnowledgeArticles: function (categoryId) {
      var sb = getClient();
      if (!sb) return Promise.reject(new Error('Supabase не настроен'));
      var q = sb.from('knowledge_articles').select('*').order('sort_order');
      if (categoryId) q = q.eq('category_id', categoryId);
      return q.then(function (res) { if (res.error) throw res.error; return res.data || []; });
    },

    fetchDocumentCategories: function () {
      var sb = getClient();
      if (!sb) return Promise.reject(new Error('Supabase не настроен'));
      return sb.from('document_categories').select('*').order('sort_order')
        .then(function (res) { if (res.error) throw res.error; return res.data || []; });
    },

    fetchDocuments: function (onlyWithFiles) {
      var sb = getClient();
      if (!sb) return Promise.reject(new Error('Supabase не настроен'));
      var q = sb.from('documents').select('*').order('created_at', { ascending: false });
      if (onlyWithFiles) q = q.not('file_url', 'is', null).neq('file_url', '');
      return q.then(function (res) { if (res.error) throw res.error; return res.data || []; });
    },

    cleanupEmptyDocuments: function () {
      var sb = getClient();
      if (!sb) return Promise.reject(new Error('Supabase не настроен'));
      return sb.from('documents').delete().is('file_url', null)
        .then(function (res) {
          if (res.error) throw res.error;
          return true;
        });
    },

    insertDocument: function (row) {
      var sb = getClient();
      if (!sb) return Promise.reject(new Error('Supabase не настроен'));
      return sb.from('documents').insert(row).select('*').single()
        .then(function (res) {
          if (res.error) throw res.error;
          return res.data;
        });
    },

    deleteDocument: function (doc) {
      var sb = getClient();
      if (!sb) return Promise.reject(new Error('Supabase не настроен'));
      if (!doc || !doc.id) return Promise.reject(new Error('Документ не найден'));
      var removeStorage = Promise.resolve();
      if (doc.file_path) {
        removeStorage = sb.storage.from('documents').remove([doc.file_path]).then(function (res) {
          if (res.error) throw res.error;
          return true;
        });
      }
      return removeStorage.then(function () {
        return sb.from('documents').delete().eq('id', doc.id);
      }).then(function (res) {
        if (res.error) throw res.error;
        return true;
      });
    },

    uploadDocument: function (file, meta) {
      var sb = getClient();
      var self = this;
      if (!sb) return Promise.reject(new Error('Supabase не настроен'));
      if (!file) return Promise.reject(new Error('Файл не выбран'));
      meta = meta || {};
      return self.getCurrentEmail().then(function (currentEmail) {
        var authEmail = meta.email || currentEmail || '';
        var authPassword = meta.password || '';
        return self.ensureAuthenticated(authEmail, authPassword, {}, false);
      }).then(function () {
        return withTimeout(sb.auth.getSession(), 8000, 'Таймаут Supabase');
      }).then(function (result) {
        var session = result.data.session;
        if (!session || !session.user) {
          throw new Error('Не авторизован. Выйдите и войдите снова через login.html.');
        }
        var userId = session.user.id;
        var email = session.user.email || meta.email || '';
        var origName = file.name || 'document';
        var storageName = sanitizeStorageFileName(origName);
        var path = userId + '/' + Date.now() + '_' + storageName;
        var contentType = guessDocumentMimeType(origName, file.type);
        return withTimeout(
          sb.storage.from('documents').upload(path, file, {
            upsert: false,
            contentType: contentType,
            cacheControl: '3600'
          }),
          60000,
          'Таймаут загрузки файла'
        ).then(function (res) {
          if (res.error) throw new Error(storageErrorMessage(res.error));
          var pub = sb.storage.from('documents').getPublicUrl(path);
          var docRow = {
            id: 'doc-' + Date.now() + '-' + Math.random().toString(36).slice(2, 8),
            category_id: meta.categoryId || 'regulations',
            title: (meta.title || origName.replace(/\.[^.]+$/, '')).trim() || origName,
            description: meta.description || '',
            badge: meta.badge || null,
            updated_label: 'Только что',
            sort_order: 0,
            file_url: pub.data.publicUrl,
            file_path: path,
            file_name: origName,
            file_size: file.size || 0,
            mime_type: contentType,
            uploaded_by: userId,
            user_email: email
          };
          return sb.from('documents').insert(docRow).select('*').single().then(function (ins) {
            if (ins.error) {
              sb.storage.from('documents').remove([path]).catch(function () {});
              if ((ins.error.message || '').indexOf('column') >= 0 || ins.error.code === 'PGRST204') {
                throw new Error('Таблица documents не обновлена. Выполните 013_documents_storage.sql в Supabase.');
              }
              throw ins.error;
            }
            return ins.data;
          });
        });
      }).catch(function (err) {
        if (err && err.message) return Promise.reject(err);
        return Promise.reject(new Error(storageErrorMessage(err)));
      });
    },

    uploadReportPhotos: function (files, meta) {
      var sb = getClient();
      var self = this;
      if (!sb) return Promise.reject(new Error('Supabase не настроен'));
      if (!files || !files.length) return Promise.resolve([]);
      meta = meta || {};
      var list = Array.from(files).slice(0, 5);
      return self.getCurrentEmail().then(function (currentEmail) {
        var authEmail = meta.email || currentEmail || '';
        var authPassword = meta.password || '';
        return self.ensureAuthenticated(authEmail, authPassword, {}, false);
      }).then(function () {
        return withTimeout(sb.auth.getSession(), 8000, 'Таймаут Supabase');
      }).then(function (result) {
        var session = result.data.session;
        if (!session || !session.user) {
          throw new Error('Не авторизован. Выйдите и войдите снова через login.html.');
        }
        var userId = session.user.id;
        var baseTs = Date.now();
        return Promise.all(list.map(function (file, index) {
          var origName = file.name || ('photo_' + (index + 1) + '.jpg');
          var contentType = guessDocumentMimeType(origName, file.type);
          if (contentType.indexOf('image/') !== 0) {
            return Promise.reject(new Error('Можно загружать только изображения (JPG, PNG, WebP)'));
          }
          if ((file.size || 0) > 10485760) {
            return Promise.reject(new Error('Файл «' + origName + '» превышает 10 МБ'));
          }
          var storageName = sanitizeStorageFileName(origName);
          var path = userId + '/reports/' + baseTs + '_' + index + '_' + storageName;
          return withTimeout(
            sb.storage.from('documents').upload(path, file, {
              upsert: false,
              contentType: contentType,
              cacheControl: '3600'
            }),
            60000,
            'Таймаут загрузки фото'
          ).then(function (res) {
            if (res.error) throw new Error(storageErrorMessage(res.error));
            var pub = sb.storage.from('documents').getPublicUrl(path);
            return {
              url: pub.data.publicUrl,
              path: path,
              name: origName,
              mime_type: contentType,
              size: file.size || 0
            };
          });
        }));
      }).catch(function (err) {
        if (err && err.message) return Promise.reject(err);
        return Promise.reject(new Error(storageErrorMessage(err)));
      });
    },

    fetchScheduleShifts: function (email) {
      var sb = getClient();
      if (!sb) return Promise.reject(new Error('Supabase не настроен'));
      if (!email) {
        return sb.from('schedule_shifts').select('*').is('user_email', null).order('shift_date')
          .then(function (res) { if (res.error) throw res.error; return res.data || []; });
      }
      return Promise.all([
        sb.from('schedule_shifts').select('*').is('user_email', null).order('shift_date'),
        sb.from('schedule_shifts').select('*').eq('user_email', email).order('shift_date')
      ]).then(function (results) {
        if (results[0].error) throw results[0].error;
        if (results[1].error) throw results[1].error;
        var merged = (results[0].data || []).concat(results[1].data || []);
        var seen = {};
        return merged.filter(function (row) {
          if (seen[row.id]) return false;
          seen[row.id] = true;
          return true;
        }).sort(function (a, b) {
          return String(a.shift_date).localeCompare(String(b.shift_date));
        });
      });
    },

    fetchSiteSetting: function (key) {
      var sb = getClient();
      if (!sb) return Promise.reject(new Error('Supabase не настроен'));
      return sb.from('site_settings').select('value').eq('key', key).maybeSingle()
        .then(function (res) { if (res.error) throw res.error; return res.data ? res.data.value : null; });
    },

    getCurrentEmail: function () {
      var sb = getClient();
      if (!sb) return Promise.resolve('');
      return sb.auth.getUser().then(function (result) {
        if (result.data.user && result.data.user.email) return result.data.user.email;
        try {
          var ud = JSON.parse(localStorage.getItem('userData') || '{}');
          return ud.email || '';
        } catch (e) { return ''; }
      }).catch(function () {
        try {
          var ud = JSON.parse(localStorage.getItem('userData') || '{}');
          return ud.email || '';
        } catch (e2) { return ''; }
      });
    },

    migrateAllFromLocalStorage: function () {
      var self = this;
      if (!self.isEnabled()) return Promise.reject(new Error('Supabase не настроен'));
      var report = { migrated: [], errors: [] };

      function push(key, promise) {
        return promise.then(function () {
          report.migrated.push(key);
        }).catch(function (err) {
          report.errors.push({ key: key, message: (err && err.message) || String(err) });
        });
      }

      var chain = Promise.resolve();

      function readJson(key) {
        try {
          var raw = localStorage.getItem(key);
          return raw ? JSON.parse(raw) : null;
        } catch (e) { return null; }
      }

      var registries = [
        { key: 'leshoz_employees_registry', save: function (d) { return self.saveEmployees(d); } },
        { key: 'leshoz_equipment_registry', save: function (d) { return self.saveEquipment(d); } },
        { key: 'leshoz_plots_registry', save: function (d) { return self.savePlots(d); } },
        { key: 'leshoz_projects_registry', save: function (d) { return self.saveProjects(d); } }
      ];

      registries.forEach(function (reg) {
        var data = readJson(reg.key);
        if (Array.isArray(data) && data.length) {
          chain = chain.then(function () { return push(reg.key, reg.save(data)); });
        }
      });

      return chain.then(function () { return report; });
    }
  };

  LeshozDB.init();
  global.LeshozDB = LeshozDB;
})(typeof window !== 'undefined' ? window : this);

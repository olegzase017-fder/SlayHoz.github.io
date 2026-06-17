// Контент разделов базы знаний — интерактивные темы
(function (global) {
  'use strict';

  function topic(id, title, type, data) {
    return Object.assign({ id: id, title: title, type: type }, data || {});
  }

  var TOPICS = {
    safety: [
      topic('tb-regulations', 'Регламент ТБ в лесу', 'interactive', {
        lead: 'Обязательные правила перед выходом на участок и во время смены.',
        steps: [
          { title: 'Инструктаж', text: 'Пройдите вводный и первичный инструктаж. Запись в журнале — до начала работ.' },
          { title: 'Наряд-допуск', text: 'На опасные работы (валка, работа с техникой) оформляется наряд-допуск с перечнем мер безопасности.' },
          { title: 'Допуск к смене', text: 'Без каски, перчаток и сигнального жилета к работам не допускают. Сообщите бригадиру о плохом самочувствии.' },
          { title: 'Остановка работ', text: 'При нарушении ТБ, непогоде или неисправности инструмента работы приостанавливают до устранения риска.' }
        ],
        courseId: 'safety-forest',
        moduleIndex: 0,
        actionLabel: 'Открыть модуль курса',
        articleId: 'doc-001'
      }),
      topic('ppe', 'Средства индивидуальной защиты', 'checklist', {
        lead: 'Отметьте выданные и проверенные СИЗ перед выходом на смену.',
        checklist: [
          { id: 'helmet', text: 'Каска с храповиком — целая, ремни затянуты' },
          { id: 'gloves', text: 'Перчатки под тип работ (антивибрационные для пилы)' },
          { id: 'glasses', text: 'Защитные очки или щиток при работе с пилой' },
          { id: 'boots', text: 'Обувь с металлическим подноском и нескользящей подошвой' },
          { id: 'vest', text: 'Сигнальный жилет (особенно в сезон охоты)' },
          { id: 'journal', text: 'Запись о выдаче СИЗ в журнале' }
        ],
        courseId: 'safety-forest',
        moduleIndex: 1,
        actionLabel: 'Модуль «СИЗ» в курсе'
      }),
      topic('chainsaw-tech', 'Работа с бензопилой и техникой', 'course', {
        lead: 'Безопасная эксплуатация бензопилы и механизированного инструмента на участке.',
        paragraphs: [
          'Перед пуском проверяют цепь, тормоз, топливо и исправность защиты.',
          'Минимальная дистанция между работниками при валке — 15 метров.',
          'После смены инструмент очищают и убирают в отведённое место.'
        ],
        courseId: 'chainsaw',
        moduleIndex: 0,
        actionLabel: 'Начать курс «Бензопила»'
      }),
      topic('first-aid-site', 'Первая помощь на участке', 'interactive', {
        lead: 'Алгоритм действий до приезда медиков в удалённых лесных условиях.',
        steps: [
          { title: 'Оценка безопасности', text: 'Убедитесь, что зона безопасна для вас и пострадавшего.' },
          { title: 'Вызов помощи', text: 'Сообщите бригадиру, вызовите 112, укажите координаты или ориентиры участка.' },
          { title: 'Остановка кровотечения', text: 'Наложите давящую повязку; при артериальном — жгут с записью времени.' },
          { title: 'Эвакуация', text: 'Организуйте транспортировку по согласованному маршруту, не оставляйте пострадавшего одного.' }
        ],
        courseId: 'first-aid',
        moduleIndex: 0,
        actionLabel: 'Курс «Первая помощь»'
      }),
      topic('final-tests', 'Итоговые тесты и чек-листы', 'checklist', {
        lead: 'Контроль готовности к аттестации по технике безопасности.',
        checklist: [
          { id: 'modules', text: 'Пройдены все модули курса «Техника безопасности в лесу»' },
          { id: 'quiz', text: 'Итоговый тест сдан с результатом не менее 70%' },
          { id: 'ppe-check', text: 'Чек-лист СИЗ заполнен и подписан' },
          { id: 'journal', text: 'Журнал инструктажей актуален' },
          { id: 'briefing', text: 'Бригадир провёл устный опрос по нештатным ситуациям' }
        ],
        courseId: 'safety-forest',
        moduleIndex: 3,
        actionLabel: 'Пройти итоговый тест'
      })
    ],
    tools: [
      topic('chainsaw-guide', 'Бензопила: техника и ТБ', 'course', {
        lead: 'Руководство по безопасной работе с бензопилой.',
        courseId: 'chainsaw',
        moduleIndex: 1,
        actionLabel: 'Открыть урок'
      }),
      topic('power-tools', 'Электроинструмент', 'interactive', {
        lead: 'Правила работы с электроинструментом на участке.',
        steps: [
          { title: 'Проверка', text: 'Исправность кабеля, заземление, УЗО на объекте.' },
          { title: 'СИЗ', text: 'Очки, перчатки, обувь с защитой.' },
          { title: 'Работа', text: 'Не работать мокрыми руками, не оставлять без присмотра.' }
        ],
        url: 'https://normativ.kontur.ru/document?moduleId=1&documentId=501429',
        actionLabel: 'Нормативный документ'
      }),
      topic('moisture-meter', 'Влагомер и измерения', 'article', {
        lead: 'Использование измерительных приборов при обследовании древесины.',
        paragraphs: [
          'Влагомер применяют для контроля влажности брёвен и пиломатериалов.',
          'Замеры делают в нескольких точках, результат фиксируют в журнале.',
          'Калибровку прибора проверяют перед сезоном работ.'
        ],
        courseId: 'inventory',
        moduleIndex: 1,
        actionLabel: 'Курс «Инвентаризация»'
      }),
      topic('tool-care', 'Уход и хранение', 'checklist', {
        lead: 'Чек-лист после смены для ручного и механизированного инструмента.',
        checklist: [
          { id: 'clean', text: 'Инструмент очищен от смолы и опилок' },
          { id: 'oil', text: 'Смазка и масло по регламенту' },
          { id: 'case', text: 'Убран в кейс или на склад' },
          { id: 'defect', text: 'Неисправности записаны в журнал' }
        ]
      }),
      topic('tool-log', 'Журнал выдачи инструмента', 'article', {
        lead: 'Учёт выдачи и возврата инструмента бригаде.',
        paragraphs: [
          'Каждая выдача фиксируется: дата, ФИО, наименование, состояние.',
          'При возврате отмечают повреждения и необходимость ремонта.',
          'Журнал хранится у бригадира и предъявляется при проверках.'
        ],
        courseId: 'documentation',
        moduleIndex: 1,
        actionLabel: 'Курс «Документация»'
      })
    ],
    reforestation: [
      topic('planting', 'Посадка саженцев', 'course', {
        courseId: 'planting',
        moduleIndex: 2,
        actionLabel: 'Урок «Технология посадки»',
        url: 'https://welikepotato.ru/wp-content/uploads/2024/05/gost-r-material-posadochnyj-plodovyh-i-yagodnyh-kultur.tehnich.-usl._pervaya-red-ya.pdf'
      }),
      topic('soil-prep', 'Подготовка почвы', 'interactive', {
        steps: [
          { title: 'Очистка', text: 'Удаление пней, кустарника и мусора.' },
          { title: 'Почва', text: 'Рыхление, при необходимости внесение перегноя.' },
          { title: 'Разметка', text: 'Схема посадки по проекту участка.' }
        ],
        courseId: 'planting',
        moduleIndex: 1,
        actionLabel: 'Модуль курса'
      }),
      topic('seasonal', 'Сезонные работы', 'article', {
        paragraphs: [
          'Весна — основное окно посадки; осень — подготовка участков.',
          'Летом — полив и прополка в засушливые периоды.',
          'Зимой — планирование и заказ посадочного материала.'
        ]
      }),
      topic('young-care', 'Уход за молодыми насаждениями', 'checklist', {
        checklist: [
          { id: 'weed', text: 'Прополка конкурентной растительности' },
          { id: 'water', text: 'Полив в засуху' },
          { id: 'pest', text: 'Осмотр на вредителей' },
          { id: 'replace', text: 'Подсадка погибших саженцев' }
        ],
        courseId: 'reforestation',
        moduleIndex: 3,
        actionLabel: 'Курс «Лесовосстановление»'
      }),
      topic('survival', 'Контроль приживаемости', 'course', {
        courseId: 'planting',
        moduleIndex: 4,
        actionLabel: 'Модуль «Контроль приживаемости»'
      })
    ],
    ecology: [
      topic('eco-law', 'Экологическое законодательство', 'link', {
        url: 'https://www.consultant.ru/document/cons_doc_LAW_92445/',
        actionLabel: 'Лесной кодекс РФ',
        paragraphs: ['Основные требования к лесопользованию и охране лесов.']
      }),
      topic('protected-species', 'Охраняемые виды', 'interactive', {
        steps: [
          { title: 'Идентификация', text: 'Сверка с перечнем охраняемых видов региона.' },
          { title: 'Стоп работ', text: 'При обнаружении — приостановка и сообщение специалисту.' },
          { title: 'Документирование', text: 'Фото и координаты в полевой журнал.' }
        ],
        courseId: 'ecology',
        moduleIndex: 1,
        actionLabel: 'Курс «Экология»'
      }),
      topic('monitoring', 'Мониторинг среды', 'article', {
        paragraphs: ['Регулярный контроль почв, воды и состояния подроста.', 'Данные входят в годовую отчётность.'],
        courseId: 'ecology',
        moduleIndex: 2,
        actionLabel: 'Модуль мониторинга'
      }),
      topic('quarantine', 'Карантинные зоны', 'checklist', {
        checklist: [
          { id: 'map', text: 'Границы зон отмечены на карте участка' },
          { id: 'access', text: 'Ограничен доступ посторонних' },
          { id: 'report', text: 'Отчёт передан лесничеству' }
        ]
      }),
      topic('reports', 'Отчёты для надзорных органов', 'course', {
        courseId: 'documentation',
        moduleIndex: 2,
        actionLabel: 'Курс по отчётности'
      })
    ],
    regulations: [
      topic('forest-code', 'Лесной кодекс и подзаконные акты', 'link', {
        url: 'https://www.consultant.ru/document/cons_doc_LAW_92445/',
        actionLabel: 'Открыть документ'
      }),
      topic('gost-seed', 'ГОСТ на посадочный материал', 'link', {
        url: 'https://welikepotato.ru/wp-content/uploads/2024/05/gost-r-material-posadochnyj-plodovyh-i-yagodnyh-kultur.tehnich.-usl._pervaya-red-ya.pdf',
        actionLabel: 'Открыть ГОСТ'
      }),
      topic('internal-rules', 'Внутренние регламенты ЛесХоз', 'article', {
        paragraphs: ['Приказы, инструкции и стандарты предприятия.', 'Актуальные версии — в разделе «Документы».'],
        actionLabel: 'Перейти в документы',
        pageLink: 'tools-documents.html'
      }),
      topic('templates', 'Шаблоны актов и журналов', 'checklist', {
        checklist: [
          { id: 'instruction', text: 'Журнал инструктажей' },
          { id: 'ppe', text: 'Журнал выдачи СИЗ' },
          { id: 'work', text: 'Наряд-допуск на опасные работы' },
          { id: 'incident', text: 'Акт о несчастном случае' }
        ]
      }),
      topic('archive', 'Архив изменений', 'article', {
        paragraphs: ['История изменений регламентов с датами вступления в силу.'],
        pageLink: 'tools-documents.html',
        actionLabel: 'Архив документов'
      })
    ],
    interactive: [
      topic('guide-planting', 'Гайд: посадка саженцев', 'link', {
        url: 'https://rutube.ru/video/7c7dabe7c1c5015101b1830a71329e50/',
        actionLabel: 'Смотреть видео-гайд',
        paragraphs: ['Пошаговое видео с демонстрацией посадки.']
      }),
      topic('video-chainsaw', 'Видео: бензопила', 'link', {
        url: 'https://rutube.ru/video/e7b562bd277afeab505cefef3058c7b7/',
        actionLabel: 'Смотреть видео',
        courseId: 'chainsaw',
        moduleIndex: 0
      }),
      topic('sim-tb', 'Симулятор ТБ', 'link', {
        url: 'https://трисмены.рф/',
        actionLabel: 'Запустить симулятор',
        paragraphs: ['Интерактивный тренажёр по технике безопасности.']
      }),
      topic('tests', 'Интерактивные тесты', 'course', {
        courseId: 'safety-forest',
        moduleIndex: 3,
        actionLabel: 'Пройти тест ТБ'
      }),
      topic('scenarios', 'Сценарии для бригад', 'interactive', {
        steps: [
          { title: 'Пожар', text: 'Алгоритм: сообщить, отойти по ветру, не гасить крупный очаг самостоятельно.' },
          { title: 'Травма', text: 'Остановить работу, оказать помощь, вызвать медиков.' },
          { title: 'Разбор', text: 'Бригадир фиксирует выводы в журнале, повторный инструктаж при необходимости.' }
        ],
        courseId: 'safety-forest',
        moduleIndex: 3,
        actionLabel: 'Модуль «Нештатные ситуации»'
      })
    ]
  };

  global.KnowledgeContent = {
    getTopics: function (categoryId) {
      return (TOPICS[categoryId] || []).slice();
    },
    getTopic: function (categoryId, topicId) {
      var list = TOPICS[categoryId] || [];
      for (var i = 0; i < list.length; i++) {
        if (list[i].id === topicId) return list[i];
      }
      return null;
    }
  };
})(typeof window !== 'undefined' ? window : this);

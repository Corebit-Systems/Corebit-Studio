import type { Locale } from './getDictionary';
import { searchLocales } from './searchUrls';

export const commercialServiceIds = ['website-development', 'web-app-development', 'ai-integration', 'data-automation', 'website-redesign', 'booking-system-development'] as const;
export type CommercialServiceId = (typeof commercialServiceIds)[number];

// Only known service IDs can carry enquiry context; never propagate a raw URL.
export function commercialLandingPath(locale: string, service: unknown): string | undefined {
  const id = commercialServiceIds.find(candidate => candidate === service);
  return id && searchLocales.some(candidate => candidate === locale) ? `/${locale}/services/${id}` : undefined;
}

export function isCommercialLandingPath(locale: string, path: unknown): path is string {
  return typeof path === 'string' && commercialServiceIds.some(id => commercialLandingPath(locale, id) === path);
}
// The global header/footer must carry the same context as the article CTA.
// Match only exact, canonical service routes; never copy a visitor's query or a raw URL.
export function commercialContactHref(locale: string, pathname: string): string | undefined {
  const id = commercialServiceIds.find(candidate => commercialLandingPath(locale, candidate) === pathname);
  return id ? `/${locale}?landingService=${id}#contact` : undefined;
}

type Service = [title: string, summary: string, intro: string, deliverables: string[], estimate: string];
type Copy = { heading: string; cta: string; case: string; scope: string; quote: string; related: string; price: string; items: Service[] };

export const commercialServiceCopy: Record<Locale, Copy> = {
  "en": {
    "heading": "Custom development services",
    "cta": "Discuss your project",
    "case": "See how POLAKO works",
    "scope": "What we can build",
    "quote": "How we estimate your project",
    "related": "Other development services",
    "price": "See website packages",
    "items": [
      [
        "Business website development in Montenegro",
        "Build a fast, multilingual website with clear pricing, enquiries and online booking when needed.",
        "A website should help potential customers choose a service and contact you. We plan the pages around actual customer questions, from service details and opening hours to a booking request on a phone.",
        [
          "Mobile-first website and accessible navigation",
          "Language versions, business information and search-ready pages",
          "Contact forms and optional appointment or booking integrations"
        ],
        "Share your existing website, business services, languages and required integrations. A basic website package starts at €360 with full upfront payment (€400 in two milestones); booking systems, extra languages and external services are scoped separately."
      ],
      [
        "Custom web application development",
        "Build a web application, portal, PWA or tailored business system around your workflow.",
        "If your team relies on spreadsheets, messages and several disconnected tools, a tailored application may help. We map the workflow, decide which actions can be automated and build the interface and data model to match.",
        [
          "Customer-facing portals, dashboards and progressive web apps",
          "Roles, access and validation appropriate to the project",
          "Integrations, deployment, testing and maintainable code"
        ],
        "Tell us what users need to accomplish, what systems hold your data and which roles need access. We agree scope and quote by features and complexity; POLAKO is a real example of a multilingual PWA."
      ],
      [
        "AI integration and chatbot development",
        "Add an AI assistant, multilingual translation or knowledge-based answers to your website or application.",
        "An AI assistant works best when it answers from relevant information instead of promising it knows everything. We plan the knowledge sources, limits, fallback behavior and privacy requirements before connecting a model.",
        [
          "Website assistants grounded in relevant documentation",
          "Translation and multilingual workflows",
          "Input validation, boundaries, cost controls and practical testing"
        ],
        "Send a list of the questions your assistant should handle, the source documents, languages and expected volume. Model usage and maintenance are priced separately from development."
      ],
      [
        "Data automation, web crawlers and API integration",
        "Automate recurring collection, validation and publishing of business information from permitted sources.",
        "Manual updates get expensive when you track prices, schedules or listings across many sources. We build source-specific collectors and scheduled jobs with validation and failure handling, and preserve the last verified information if a source stops responding.",
        [
          "API connections and permitted data collection",
          "Scheduled workers, transformation and duplicate detection",
          "Monitoring, freshness indicators and failure handling"
        ],
        "List the sources, update frequency, required fields and intended use. We check access terms and the reliability of each source first. External APIs, hosting and ongoing maintenance are quoted separately."
      ],
      [
        "Website redesign in Montenegro",
        "Modernise an outdated business website without losing its existing search visibility, useful content or customer enquiries.",
        "A complete rebuild is not always necessary. We review your current mobile experience, indexed pages, contact and booking flow, then propose targeted improvements or a new design. Before launch we map old URLs to their replacements and check redirects, forms and analytics.",
        [
          "Mobile redesign, clearer service pages and faster first loading",
          "Migration of content, URL mapping and technical SEO checks",
          "Testing enquiry forms and existing integrations before launch"
        ],
        "Share your current website, the pages that bring customers, the features you must keep and what is not working. We agree whether targeted fixes or a rebuild make sense and quote the work in writing."
      ],
      [
        "Online booking system development in Montenegro",
        "Build online reservations, appointments and scheduling around your existing business workflow, without automatically replacing your CRM or PMS.",
        "A booking form should reduce staff workload, not create another disconnected inbox. We map the process from available slots to confirmation, cancellations and notifications. Hotels, restaurants and rentals have different availability rules, and we verify integration access before proposing real-time bookings.",
        [
          "Availability calendar and reservation or appointment requests",
          "Staff approval, notifications and cancellation rules",
          "Integration with existing booking software where supported"
        ],
        "Send your current website, system name, booking rules and the steps staff perform manually. We can start with a booking request and staff approval, then scope live availability, payments and integrations separately."
      ]
    ]
  },
  "ru": {
    "heading": "Разработка на заказ",
    "cta": "Обсудить проект",
    "case": "Посмотреть, как устроен POLAKO",
    "scope": "Что можем разработать",
    "quote": "Как рассчитываем стоимость",
    "related": "Другие услуги разработки",
    "price": "Посмотреть пакеты сайтов",
    "items": [
      [
        "Создание сайтов для бизнеса в Черногории",
        "Разработка быстрых многоязычных сайтов с заявками, понятными ценами и онлайн-бронированием.",
        "Сайт должен помогать человеку выбрать услугу и связаться с вами. Продумываем страницы вокруг вопросов реальных клиентов: что входит в услугу, сколько она стоит, где вы находитесь и как записаться с телефона.",
        [
          "Адаптивный дизайн и удобная навигация",
          "Языковые версии, информация о бизнесе и техническое SEO",
          "Формы заявок и, по необходимости, календарь записи"
        ],
        "Пришлите ссылку на действующий сайт, список услуг, языков и нужных подключений. Базовый пакет начинается от 360 € при полной предоплате (400 € при оплате 50/50); бронирование, дополнительные языки и внешние сервисы согласуем отдельно."
      ],
      [
        "Разработка веб-приложений и PWA на заказ",
        "Создаём веб-приложения, кабинеты, порталы и системы под процессы вашего бизнеса.",
        "Когда работа распределена между таблицами, мессенджерами и несколькими сервисами, отдельное приложение может упростить управление. Сначала изучаем процесс, затем определяем роли, данные и операции, которые имеет смысл автоматизировать.",
        [
          "Порталы, личные кабинеты, панели управления и PWA",
          "Разграничение доступа и проверка данных под задачу",
          "Интеграции, тестирование, запуск и поддерживаемый код"
        ],
        "Опишите роли пользователей, сценарии работы и существующие системы. Стоимость зависит от объёма функциональности. Реальный пример многоязычного приложения — POLAKO."
      ],
      [
        "Интеграция искусственного интеллекта и разработка чат-ботов",
        "Добавляем ИИ-помощников, автоматический перевод и ответы на основе базы знаний в сайты и приложения.",
        "ИИ полезен, когда опирается на информацию компании, а не придумывает ответы. До внедрения модели определяем источники знаний, допустимые вопросы, действия при ошибках и требования к конфиденциальности.",
        [
          "ИИ-помощник на основе справочных материалов",
          "Автоматические переводы и многоязычные сценарии",
          "Проверка ввода, ограничения, контроль расходов и тестирование"
        ],
        "Пришлите типичные вопросы клиентов, материалы для ответов, нужные языки и предполагаемую нагрузку. Использование модели и дальнейшая поддержка рассчитываются отдельно."
      ],
      [
        "Автоматизация сбора данных, парсеры и интеграции API",
        "Автоматизируем сбор, проверку и публикацию информации из разрешённых источников.",
        "Обновлять вручную цены, расписания и объявления становится дорого по мере роста проекта. Создаём отдельные сборщики для источников, расписания обновлений, проверку результатов и обработку сбоев с сохранением последней подтверждённой информации.",
        [
          "Подключение API и разрешённый сбор данных",
          "Воркеры по расписанию, нормализация и дедупликация",
          "Мониторинг, отметки актуальности и обработка ошибок"
        ],
        "Укажите источники, поля, частоту обновления и назначение данных. Сначала проверим условия доступа и надёжность источников. Внешние API, хостинг и сопровождение считаются отдельно."
      ],
      [
        "Редизайн сайта в Черногории",
        "Обновляем устаревшие сайты бизнеса: современный мобильный дизайн, понятные заявки и сохранение важных страниц в поиске.",
        "Полная переделка нужна не всегда. Проверяем мобильную версию, страницы в поиске, формы и бронирование, затем предлагаем точечные улучшения или новый дизайн. Перед запуском составляем карту старых и новых адресов, проверяем перенаправления, формы и аналитику.",
        [
          "Мобильный дизайн, понятные услуги и ускорение первой загрузки",
          "Перенос материалов, карта адресов и техническая проверка SEO",
          "Проверка заявок и существующих интеграций перед запуском"
        ],
        "Пришлите ссылку на действующий сайт, страницы, которые приводят клиентов, обязательные функции и список проблем. Согласуем, что выгоднее: исправления или полная переделка, и дадим письменную смету."
      ],
      [
        "Разработка систем онлайн-бронирования в Черногории",
        "Создаём системы бронирования, записи и управления расписанием с учётом действующей CRM или PMS.",
        "Система записи должна уменьшать нагрузку персонала, а не создавать ещё один почтовый ящик. Продумываем путь от доступного времени до подтверждения, отмены и уведомлений. У отелей, ресторанов и проката разные правила доступности; сначала проверяем возможности интеграций.",
        [
          "Календарь доступности и заявки на бронирование",
          "Подтверждение сотрудником, уведомления и правила отмены",
          "Подключение существующей системы бронирования при наличии доступа"
        ],
        "Пришлите ссылку на сайт, название используемой системы, правила бронирования и ручные операции сотрудников. Начать можно с заявки и подтверждения персоналом; доступность в реальном времени, оплаты и интеграции оцениваются отдельно."
      ]
    ]
  },
  "cnr": {
    "heading": "Razvoj softvera po mjeri",
    "cta": "Razgovarajmo o projektu",
    "case": "Pogledajte kako radi POLAKO",
    "scope": "Šta možemo razviti",
    "quote": "Kako procjenjujemo cijenu",
    "related": "Ostale usluge razvoja",
    "price": "Pogledajte pakete za sajtove",
    "items": [
      [
        "Izrada web sajtova za firme u Crnoj Gori",
        "Brzi višejezični sajtovi sa jasnim cijenama, upitima i onlajn rezervacijama po potrebi.",
        "Sajt treba da pomogne posjetiocu da odabere uslugu i stupi u kontakt s vama. Stranice planiramo prema stvarnim pitanjima klijenata: ponuda, radno vrijeme, lokacija i zakazivanje preko telefona.",
        [
          "Dizajn prilagođen telefonu i pristupačna navigacija",
          "Jezičke verzije, poslovni podaci i tehnički SEO",
          "Obrasci za upite i opcioni kalendar rezervacija"
        ],
        "Pošaljite postojeći sajt, spisak usluga, jezike i potrebne integracije. Osnovni paket počinje od 360 € uz punu uplatu (400 € pri plaćanju 50/50); rezervacije, dodatni jezici i spoljni servisi dogovaraju se posebno."
      ],
      [
        "Razvoj web aplikacija i PWA po mjeri",
        "Portali, korisnički nalozi i poslovne aplikacije prilagođene vašem načinu rada.",
        "Ako posao vodite kroz tabele, poruke i nepovezane alate, aplikacija može olakšati upravljanje. Najprije analiziramo proces, zatim uloge, podatke i korake koje vrijedi automatizovati.",
        [
          "Portali, kontrolne table i progresivne web aplikacije",
          "Kontrola pristupa i provjera podataka prema projektu",
          "Integracije, testiranje, objava i održiv kod"
        ],
        "Opišite uloge korisnika, zadatke i postojeće sisteme. Cijena zavisi od funkcionalnosti. POLAKO je stvarni primjer višejezične PWA."
      ],
      [
        "Integracija vještačke inteligencije i razvoj chatbotova",
        "AI pomoćnici, prevod i odgovori zasnovani na bazi znanja za sajtove i aplikacije.",
        "AI ima smisla kada koristi relevantne podatke firme, umjesto da izmišlja odgovore. Prije integracije dogovaramo izvore znanja, granice, postupanje u slučaju greške i privatnost.",
        [
          "AI pomoćnik zasnovan na dokumentaciji",
          "Automatski prevodi i višejezični procesi",
          "Provjera unosa, ograničenja, kontrola troškova i testiranje"
        ],
        "Pošaljite tipična pitanja, materijale, jezike i očekivani broj upita. Potrošnja modela i održavanje obračunavaju se posebno."
      ],
      [
        "Automatizacija podataka, web prikupljanje i API integracije",
        "Automatsko prikupljanje, provjera i objava podataka iz dozvoljenih izvora.",
        "Ručno ažuriranje cijena, rasporeda ili oglasa postaje skupo kako projekat raste. Razvijamo sakupljače po izvorima, zakazana ažuriranja i provjeru rezultata; pri grešci čuvamo posljednje potvrđene podatke.",
        [
          "API integracije i dozvoljeno prikupljanje podataka",
          "Zakazani procesi, normalizacija i uklanjanje duplikata",
          "Nadzor, oznake ažurnosti i obrada grešaka"
        ],
        "Navedite izvore, polja, učestalost ažuriranja i namjenu. Prvo provjeravamo uslove pristupa i pouzdanost izvora. Spoljni API, hosting i održavanje procjenjuju se posebno."
      ],
      [
        "Redizajn web sajta u Crnoj Gori",
        "Modernizacija zastarjelih poslovnih sajtova uz bolji prikaz na telefonu, jasne upite i očuvanje važnih stranica u pretrazi.",
        "Potpuna izrada od početka nije uvijek potrebna. Pregledamo prikaz na telefonu, indeksirane stranice, obrasce i rezervacije, pa predlažemo ciljane izmjene ili novi dizajn. Prije objave mapiramo stare i nove adrese i provjeravamo preusmjerenja, obrasce i analitiku.",
        [
          "Redizajn za mobilne uređaje, jasne usluge i brže učitavanje",
          "Prenos sadržaja, mapiranje adresa i tehnički SEO",
          "Provjera upita i postojećih integracija prije objave"
        ],
        "Pošaljite postojeći sajt, stranice koje dovode klijente, neophodne funkcije i probleme. Dogovorićemo da li su bolje ciljane popravke ili novi sajt i dati pisanu procjenu."
      ],
      [
        "Razvoj sistema za onlajn rezervacije u Crnoj Gori",
        "Sistemi rezervacija, zakazivanja i rasporeda prilagođeni poslovanju, uz postojeći CRM ili PMS gdje je moguće.",
        "Sistem zakazivanja treba da rastereti osoblje, a ne da uvede još jedno nepovezano sanduče. Planiramo put od slobodnog termina do potvrde, otkazivanja i obavještenja. Hoteli, restorani i rent-a-car imaju različita pravila raspoloživosti; mogućnosti integracije provjeravamo unaprijed.",
        [
          "Kalendar raspoloživosti i zahtjevi za rezervaciju",
          "Potvrda osoblja, obavještenja i pravila otkazivanja",
          "Povezivanje postojećeg sistema kada je podržano"
        ],
        "Pošaljite sajt, naziv postojećeg sistema, pravila rezervacije i korake koje osoblje obavlja ručno. Možemo početi zahtjevom uz potvrdu osoblja; dostupnost uživo, plaćanja i integracije procjenjuju se posebno."
      ]
    ]
  },
  "srb": {
    "heading": "Razvoj softvera po meri",
    "cta": "Razgovarajmo o projektu",
    "case": "Pogledajte kako radi POLAKO",
    "scope": "Šta možemo razviti",
    "quote": "Kako procenjujemo cenu",
    "related": "Ostale usluge razvoja",
    "price": "Pogledajte pakete za sajtove",
    "items": [
      [
        "Izrada sajtova za firme",
        "Brzi višejezični sajtovi sa jasnim cenama, upitima i onlajn rezervacijama kada su potrebne.",
        "Sajt treba da pomogne posetiocu da izabere uslugu i stupi u kontakt sa vama. Stranice planiramo prema stvarnim pitanjima klijenata: ponuda, radno vreme, lokacija i zakazivanje preko telefona.",
        [
          "Dizajn prilagođen telefonu i pristupačna navigacija",
          "Jezičke verzije, poslovni podaci i tehnički SEO",
          "Obrasci za upite i opcioni kalendar zakazivanja"
        ],
        "Pošaljite postojeći sajt, spisak usluga, jezike i potrebne integracije. Osnovni paket počinje od 360 € uz punu uplatu (400 € pri plaćanju 50/50); rezervacije, dodatni jezici i spoljni servisi dogovaraju se posebno."
      ],
      [
        "Razvoj veb aplikacija i PWA po meri",
        "Portali, korisnički nalozi i poslovne aplikacije prilagođene vašem načinu rada.",
        "Ako posao vodite kroz tabele, poruke i nepovezane alate, aplikacija može olakšati upravljanje. Najpre analiziramo proces, zatim uloge, podatke i korake koje vredi automatizovati.",
        [
          "Portali, kontrolne table i progresivne veb aplikacije",
          "Kontrola pristupa i provera podataka prema projektu",
          "Integracije, testiranje, objava i održiv kod"
        ],
        "Opišite uloge korisnika, zadatke i postojeće sisteme. Cena zavisi od funkcionalnosti. POLAKO je stvarni primer višejezične PWA."
      ],
      [
        "Integracija veštačke inteligencije i razvoj chatbotova",
        "AI pomoćnici, prevod i odgovori zasnovani na bazi znanja za sajtove i aplikacije.",
        "AI ima smisla kada koristi relevantne podatke firme umesto da izmišlja odgovore. Pre integracije dogovaramo izvore znanja, granice, postupanje u slučaju greške i privatnost.",
        [
          "AI pomoćnik zasnovan na dokumentaciji",
          "Automatski prevodi i višejezični procesi",
          "Provera unosa, ograničenja, kontrola troškova i testiranje"
        ],
        "Pošaljite tipična pitanja, materijale, jezike i očekivani broj upita. Potrošnja modela i održavanje obračunavaju se posebno."
      ],
      [
        "Automatizacija podataka, veb prikupljanje i API integracije",
        "Automatsko prikupljanje, provera i objava podataka iz dozvoljenih izvora.",
        "Ručno ažuriranje cena, rasporeda ili oglasa postaje skupo kako projekat raste. Razvijamo sakupljače po izvorima, zakazana ažuriranja i proveru rezultata; pri grešci čuvamo poslednje potvrđene podatke.",
        [
          "API integracije i dozvoljeno prikupljanje podataka",
          "Zakazani procesi, normalizacija i uklanjanje duplikata",
          "Nadzor, oznake ažurnosti i obrada grešaka"
        ],
        "Navedite izvore, polja, učestalost ažuriranja i namenu. Prvo proveravamo uslove pristupa i pouzdanost izvora. Spoljni API, hosting i održavanje procenjuju se posebno."
      ],
      [
        "Redizajn sajta za poslovanje u Crnoj Gori",
        "Modernizacija zastarelih poslovnih sajtova uz bolji prikaz na telefonu, jasne upite i očuvanje važnih stranica u pretrazi.",
        "Potpuna izrada od početka nije uvek potrebna. Pregledamo prikaz na telefonu, indeksirane stranice, obrasce i rezervacije, pa predlažemo ciljane izmene ili novi dizajn. Pre objave mapiramo stare i nove adrese i proveravamo preusmerenja, obrasce i analitiku.",
        [
          "Redizajn za mobilne uređaje, jasne usluge i brže učitavanje",
          "Prenos sadržaja, mapiranje adresa i tehnički SEO",
          "Provera upita i postojećih integracija pre objave"
        ],
        "Pošaljite postojeći sajt, stranice koje dovode klijente, neophodne funkcije i probleme. Dogovorićemo da li su bolje ciljane popravke ili novi sajt i dati pisanu procenu."
      ],
      [
        "Razvoj sistema za onlajn rezervacije",
        "Sistemi rezervacija, zakazivanja i rasporeda prilagođeni poslovanju, uz postojeći CRM ili PMS gde je moguće.",
        "Sistem zakazivanja treba da rastereti osoblje, a ne da uvede još jedno nepovezano sanduče. Planiramo put od slobodnog termina do potvrde, otkazivanja i obaveštenja. Hoteli, restorani i rent-a-car imaju različita pravila dostupnosti; mogućnosti integracije proveravamo unapred.",
        [
          "Kalendar dostupnosti i zahtevi za rezervaciju",
          "Potvrda osoblja, obaveštenja i pravila otkazivanja",
          "Povezivanje postojećeg sistema kada je podržano"
        ],
        "Pošaljite sajt, naziv postojećeg sistema, pravila rezervacije i korake koje osoblje obavlja ručno. Možemo početi zahtevom uz potvrdu osoblja; dostupnost uživo, plaćanja i integracije procenjuju se posebno."
      ]
    ]
  },
  "sq": {
    "heading": "Zhvillim softueri sipas kërkesës",
    "cta": "Diskutoni projektin",
    "case": "Shihni si funksionon POLAKO",
    "scope": "Çfarë mund të zhvillojmë",
    "quote": "Si e vlerësojmë koston",
    "related": "Shërbime të tjera zhvillimi",
    "price": "Shihni paketat për faqe",
    "items": [
      [
        "Krijim faqesh interneti për biznese",
        "Faqe të shpejta shumëgjuhëshe me çmime të qarta, kërkesa dhe rezervime online sipas nevojës.",
        "Faqja duhet t’i ndihmojë vizitorët të zgjedhin një shërbim dhe t’ju kontaktojnë. Planifikojmë përmbajtjen sipas pyetjeve reale të klientëve: oferta, orari, vendndodhja dhe rezervimi nga celulari.",
        [
          "Dizajn për celular dhe navigim i aksesueshëm",
          "Versione gjuhësore, të dhëna biznesi dhe SEO teknik",
          "Formularë kontakti dhe kalendar rezervimesh sipas nevojës"
        ],
        "Dërgoni faqen ekzistuese, shërbimet, gjuhët dhe integrimet e nevojshme. Paketa bazë fillon nga 360 € me parapagim të plotë (400 € me pagesë 50/50); rezervimet, gjuhët shtesë dhe shërbimet e jashtme përcaktohen veçmas."
      ],
      [
        "Zhvillim aplikacionesh web dhe PWA sipas kërkesës",
        "Portale, llogari përdoruesish dhe aplikacione biznesi të përshtatura me proceset tuaja.",
        "Kur puna ndahet mes tabelave, mesazheve dhe mjeteve të palidhura, një aplikacion mund të thjeshtojë menaxhimin. Fillimisht analizojmë procesin, pastaj rolet, të dhënat dhe hapat që ia vlen të automatizohen.",
        [
          "Portale, panele administrimi dhe aplikacione progresive web",
          "Kontroll aksesi dhe verifikim të dhënash sipas projektit",
          "Integrime, testim, publikim dhe kod i mirëmbajtshëm"
        ],
        "Përshkruani rolet, detyrat dhe sistemet ekzistuese. Kostoja varet nga funksionet. POLAKO është një shembull real i PWA shumëgjuhëshe."
      ],
      [
        "Integrim i inteligjencës artificiale dhe zhvillim chatbotësh",
        "Asistentë AI, përkthim dhe përgjigje bazuar në dokumentacion për faqe dhe aplikacione.",
        "AI është i dobishëm kur përdor informacionin e duhur të biznesit në vend që të shpikë përgjigje. Para integrimit përcaktojmë burimet, kufijtë, trajtimin e gabimeve dhe privatësinë.",
        [
          "Asistent AI bazuar në dokumentacion",
          "Përkthime automatike dhe procese shumëgjuhëshe",
          "Verifikim hyrjesh, kufizime, kontroll kostosh dhe testim"
        ],
        "Dërgoni pyetjet tipike, materialet, gjuhët dhe volumin e pritshëm. Përdorimi i modelit dhe mirëmbajtja llogariten veçmas."
      ],
      [
        "Automatizim të dhënash dhe integrime API",
        "Mbledhje, verifikim dhe publikim automatik i të dhënave nga burime të lejuara.",
        "Përditësimi manual i çmimeve, orareve ose listimeve kushton më shumë kur projekti rritet. Ndërtojmë mbledhës sipas burimeve, përditësime të planifikuara dhe verifikim; kur një burim dështon, ruajmë të dhënat e fundit të konfirmuara.",
        [
          "Integrime API dhe mbledhje e lejuar e të dhënave",
          "Procese të planifikuara, normalizim dhe heqje dublikatash",
          "Monitorim, shënim aktualiteti dhe trajtim gabimesh"
        ],
        "Listoni burimet, fushat, shpeshtësinë dhe qëllimin. Së pari kontrollojmë kushtet e aksesit dhe besueshmërinë. API-të e jashtme, hostimi dhe mirëmbajtja llogariten veçmas."
      ],
      [
        "Ridizajnim i faqeve të internetit në Mal të Zi",
        "Modernizojmë faqet e vjetra të biznesit për celular, kërkesa të qarta dhe ruajtjen e faqeve të rëndësishme në kërkim.",
        "Nuk nevojitet gjithmonë një faqe krejtësisht e re. Shqyrtojmë versionin për celular, faqet e indeksuara, formularët dhe rezervimet, pastaj propozojmë përmirësime ose dizajn të ri. Para publikimit hartëzojmë adresat e vjetra dhe të reja, kontrollojmë ridrejtimet, formularët dhe analitikën.",
        [
          "Ridizajnim për celular, shërbime të qarta dhe ngarkim më i shpejtë",
          "Transferim përmbajtjeje, hartë e adresave dhe SEO teknik",
          "Kontroll i kërkesave dhe integrimeve ekzistuese para publikimit"
        ],
        "Dërgoni faqen ekzistuese, faqet që sjellin klientë, funksionet që duhen ruajtur dhe problemet. Përcaktojmë nëse duhen korrigjime ose një faqe e re dhe japim një ofertë me shkrim."
      ],
      [
        "Zhvillim i sistemeve të rezervimit online në Mal të Zi",
        "Sisteme rezervimi, takimesh dhe orari sipas procesit të biznesit, me CRM ose PMS ekzistues kur është e mundur.",
        "Sistemi duhet të ulë ngarkesën e stafit, jo të krijojë një kanal tjetër të shkëputur. Planifikojmë hapat nga oraret e lira deri në konfirmim, anulim dhe njoftime. Hotelet, restorantet dhe makinat me qira kanë rregulla të ndryshme; kontrollojmë integrimet paraprakisht.",
        [
          "Kalendar disponueshmërie dhe kërkesa rezervimi",
          "Konfirmim nga stafi, njoftime dhe rregulla anulimi",
          "Integrim me sistemet ekzistuese kur mbështetet"
        ],
        "Dërgoni faqen, emrin e sistemit ekzistues, rregullat dhe hapat që kryen stafi manualisht. Mund të fillojmë me kërkesa që konfirmon stafi; disponueshmëria në kohë reale, pagesat dhe integrimet vlerësohen veçmas."
      ]
    ]
  }
};
export function commercialServiceLinks(locale: Locale) {
  return commercialServiceIds.map((id, i) => ({ id, href: `/${locale}/services/${id}`, title: commercialServiceCopy[locale].items[i][0] }));
}

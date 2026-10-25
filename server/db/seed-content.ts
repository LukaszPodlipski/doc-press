// Seed demo content for `pnpm db:seed`.

export type SeedStatus = 'draft' | 'in_review' | 'rejected' | 'published'

export interface SeedArticle {
  title: string
  slug?: string
  lead: string
  status: SeedStatus
  /** rejected once before, revised and resubmitted */
  resubmitted?: boolean
}

export interface SeedSection {
  heading: string
  text: string
}

export interface SeedCategory {
  name: string
  /** specialization of the authors; null means any doctor */
  specialization: string | null
  tags: string[]
  sections: SeedSection[]
  checklist: { heading: string; items: string[] }
  articles: SeedArticle[]
}

export const specializations = [
  'kardiologia',
  'pediatria',
  'dermatologia',
  'neurologia',
  'endokrynologia',
  'psychiatria',
  'ortopedia',
  'ginekologia',
]

export const specializationBios: Record<string, string> = {
  kardiologia: 'Zajmuje się profilaktyką chorób serca i opieką nad osobami z nadciśnieniem.',
  pediatria: 'Opiekuje się dziećmi od pierwszych dni życia do końca szkoły podstawowej.',
  dermatologia: 'Przyjmuje pacjentów ze zmianami skórnymi i prowadzi badania znamion.',
  neurologia: 'Zajmuje się bólami głowy, zaburzeniami snu i chorobami nerwów obwodowych.',
  endokrynologia: 'Prowadzi pacjentów z chorobami tarczycy i zaburzeniami gospodarki cukrowej.',
  psychiatria: 'Pomaga osobom z depresją, zaburzeniami lękowymi i problemami ze snem.',
  ortopedia: 'Leczy urazy narządu ruchu i bóle kręgosłupa u osób aktywnych.',
  ginekologia: 'Prowadzi profilaktykę ginekologiczną i opiekę nad kobietami w ciąży.',
}

export const bioExtras = [
  'Na blogu pisze o tym, jak przygotować się do wizyty i o co pytać lekarza.',
  'Prowadzi zajęcia ze studentami medycyny.',
  'Od kilku lat przyjmuje w przychodni podstawowej opieki zdrowotnej.',
  'Interesuje się edukacją zdrowotną i prostym językiem w medycynie.',
  'Po godzinach biega i namawia do tego swoich pacjentów.',
  'Współpracuje z fundacjami, które organizują bezpłatne badania przesiewowe.',
]

export const tags = [
  'profilaktyka',
  'badania krwi',
  'ciśnienie tętnicze',
  'cholesterol',
  'szczepienia',
  'gorączka',
  'alergia',
  'trądzik',
  'znamiona',
  'migrena',
  'sen',
  'stres',
  'tarczyca',
  'cukrzyca',
  'odporność',
  'aktywność fizyczna',
  'dieta',
  'depresja',
  'kręgosłup',
]

export const rejectionComments = [
  'Brakuje źródeł do danych w drugim akapicie. Proszę dodać odnośnik do aktualnych wytycznych.',
  'Tytuł obiecuje więcej, niż daje tekst. Proszę doprecyzować, kiedy trzeba zgłosić się do lekarza.',
  'Akapit o objawach jest zbyt ogólny. Proszę oddzielić objawy typowe od tych, które wymagają pilnej pomocy.',
  'Kilka zdań można odczytać jako zalecenie leczenia. Proszę je przeformułować na informację edukacyjną.',
  'Lista na końcu powtarza wstęp. Proszę ją skrócić albo zamienić na pytania, które warto zadać lekarzowi.',
]

export const closingNote =
  'Ten tekst ma charakter edukacyjny i nie zastępuje konsultacji z lekarzem. Jeśli objawy budzą Twój niepokój, umów się na wizytę.'

export const landing = {
  title: 'Artykuły o zdrowiu pisane przez lekarzy',
  description: 'Szukaj według tematu lub kategorii.',
}

export const categories: SeedCategory[] = [
  {
    name: 'Serce i krążenie',
    specialization: 'kardiologia',
    tags: ['ciśnienie tętnicze', 'cholesterol', 'profilaktyka', 'aktywność fizyczna'],
    sections: [
      {
        heading: 'Kiedy zgłosić się do lekarza',
        text: 'Ból w klatce piersiowej, duszność w spoczynku albo nagłe osłabienie to sygnały, z którymi nie warto czekać. Wtedy dzwoni się pod numer alarmowy. Mniej nagłe objawy, takie jak gorsza tolerancja wysiłku, warto omówić na najbliższej wizycie.',
      },
      {
        heading: 'Co możesz zrobić sam',
        text: 'Regularny ruch, mniej soli w diecie i rezygnacja z palenia zmniejszają obciążenie serca. Pomaga też zapisywanie wyników pomiarów, bo lekarz widzi wtedy, jak ciśnienie zmienia się w ciągu tygodnia.',
      },
      {
        heading: 'Jak wygląda diagnostyka',
        text: 'Zwykle zaczyna się od wywiadu, pomiaru ciśnienia i EKG. W zależności od objawów lekarz może zlecić badania krwi, echo serca albo całodobowy zapis ciśnienia lub rytmu serca.',
      },
    ],
    checklist: {
      heading: 'Co zabrać na wizytę',
      items: [
        'zapis pomiarów ciśnienia z ostatnich dwóch tygodni',
        'listę przyjmowanych leków i suplementów',
        'wyniki wcześniejszych badań krwi i EKG',
        'informację o chorobach serca w rodzinie',
      ],
    },
    articles: [
      {
        title: 'Nadciśnienie: jak mierzyć ciśnienie w domu?',
        slug: 'jak-mierzyc-cisnienie-w-domu',
        lead: 'W gabinecie ciśnienie często wychodzi wyższe niż zwykle, bo badanie stresuje. Dlatego lekarz prosi o zapisywanie wyników z domu.',
        status: 'published',
        resubmitted: true,
      },
      {
        title: 'Cholesterol LDL i HDL: co oznaczają wyniki?',
        lead: 'Lipidogram to kilka liczb, które łatwo pomylić. Wyjaśniamy, czym różnią się frakcje cholesterolu i dlaczego lekarz patrzy na nie razem.',
        status: 'published',
      },
      {
        title: 'Kołatanie serca: kiedy to powód do niepokoju?',
        lead: 'Uczucie szybszego lub nierównego bicia serca zdarza się po kawie, w stresie i po wysiłku. Czasem jednak warto je sprawdzić.',
        status: 'published',
      },
      {
        title: 'Ruch po zawale: od czego zacząć rozmowę z kardiologiem',
        lead: 'Powrót do aktywności po zawale planuje się razem z lekarzem. Podpowiadamy, o co zapytać na pierwszej wizycie kontrolnej.',
        status: 'draft',
      },
      {
        title: 'Obrzęki nóg wieczorem: możliwe przyczyny',
        lead: 'Spuchnięte kostki po całym dniu na nogach to częsta dolegliwość. Zwykle niegroźna, ale bywa też sygnałem problemów z krążeniem.',
        status: 'in_review',
      },
      {
        title: 'Zimne dłonie i stopy: czy to problem z krążeniem?',
        lead: 'Marznięcie dłoni zimą jest normalne. Gdy palce bieleją lub sinieją nawet w ciepłym pomieszczeniu, warto porozmawiać z lekarzem.',
        status: 'rejected',
      },
    ],
  },
  {
    name: 'Zdrowie dziecka',
    specialization: 'pediatria',
    tags: ['gorączka', 'szczepienia', 'odporność', 'alergia'],
    sections: [
      {
        heading: 'Objawy, które wymagają pilnej konsultacji',
        text: 'Trudności z oddychaniem, senność, z której trudno dziecko wybudzić, odwodnienie i wysypka, która nie blednie pod naciskiem szklanki, to powody do pilnego kontaktu z lekarzem. U niemowląt próg ostrożności jest jeszcze niższy.',
      },
      {
        heading: 'Jak obserwować dziecko w domu',
        text: 'Warto zapisywać temperaturę, liczbę posiłków i mokrych pieluch oraz godziny snu. Takie notatki pomagają lekarzowi ocenić, czy stan dziecka się poprawia.',
      },
      {
        heading: 'Rola pediatry',
        text: 'Pediatra ocenia nie tylko objawy, ale też rozwój dziecka i jego historię chorób. Dlatego dobrze, jeśli dziecko ma stałego lekarza, który zna je od pierwszych wizyt.',
      },
    ],
    checklist: {
      heading: 'Co przygotować przed wizytą',
      items: [
        'książeczkę zdrowia dziecka',
        'notatki z pomiarami temperatury',
        'informację o lekach podanych w ostatnich dniach',
        'listę pytań, żeby o niczym nie zapomnieć',
      ],
    },
    articles: [
      {
        title: 'Gorączka u dziecka: kiedy iść do lekarza?',
        lead: 'Gorączka sama w sobie nie jest chorobą, tylko reakcją organizmu na infekcję. Ważniejsze od liczby na termometrze jest to, jak dziecko się zachowuje.',
        status: 'published',
      },
      {
        title: 'Kalendarz szczepień: jak przygotować dziecko do wizyty',
        lead: 'Szczepienie trwa chwilę, ale dobre przygotowanie zmniejsza stres dziecka i rodzica. Podpowiadamy, o czym pamiętać przed wizytą i po niej.',
        status: 'published',
        resubmitted: true,
      },
      {
        title: 'Katar u niemowlęcia: jak ułatwić mu oddychanie',
        lead: 'Niemowlę oddycha głównie nosem, więc nawet zwykły katar utrudnia mu jedzenie i sen. Kilka prostych sposobów przynosi ulgę.',
        status: 'published',
      },
      {
        title: 'Ząbkowanie: jakie objawy są typowe',
        lead: 'Ślinienie, rozdrażnienie i gryzienie wszystkiego wokół to typowe objawy ząbkowania. Wysoka gorączka do nich nie należy.',
        status: 'published',
      },
      {
        title: 'Alergia pokarmowa u małego dziecka: pierwsze sygnały',
        lead: 'Wysypka po nowym posiłku, bóle brzucha czy wymioty mogą mieć różne przyczyny. Opisujemy, kiedy warto pomyśleć o alergii.',
        status: 'draft',
      },
      {
        title: 'Częste infekcje w przedszkolu: kiedy szukać przyczyny',
        lead: 'W pierwszym roku przedszkola dziecko choruje często i zwykle jest to normalne. Są jednak sytuacje, w których warto pogłębić diagnostykę.',
        status: 'in_review',
        resubmitted: true,
      },
    ],
  },
  {
    name: 'Skóra',
    specialization: 'dermatologia',
    tags: ['znamiona', 'trądzik', 'alergia', 'profilaktyka'],
    sections: [
      {
        heading: 'Na co zwrócić uwagę',
        text: 'Zmiana, która szybko rośnie, krwawi, swędzi albo wygląda inaczej niż pozostałe, powinna trafić do dermatologa. Pomocne bywa zdjęcie zrobione co kilka miesięcy w tym samym świetle.',
      },
      {
        heading: 'Codzienna pielęgnacja',
        text: 'Delikatne mycie, regularne nawilżanie i ochrona przed słońcem wystarczają większości osób. Im prostsza pielęgnacja, tym łatwiej ustalić, co skórze szkodzi.',
      },
      {
        heading: 'Jak wygląda wizyta u dermatologa',
        text: 'Lekarz ogląda skórę, często pod dermatoskopem, i pyta o przebieg zmian. Czasem potrzebne są dodatkowe badania, na przykład testy płatkowe albo pobranie wycinka.',
      },
    ],
    checklist: {
      heading: 'Przed wizytą',
      items: [
        'zmyj makijaż i nie nakładaj kremu na badane miejsce',
        'przygotuj zdjęcia zmiany z ostatnich miesięcy',
        'spisz kosmetyki i leki, których używasz',
        'zanotuj, kiedy zmiana się pojawiła',
      ],
    },
    articles: [
      {
        title: 'Znamiona na skórze: co powinno zaniepokoić?',
        lead: 'Większość znamion jest niegroźna. Warto jednak wiedzieć, jakie zmiany kształtu, koloru i wielkości są sygnałem do wizyty.',
        status: 'published',
      },
      {
        title: 'Trądzik u dorosłych: skąd się bierze',
        lead: 'Trądzik nie kończy się zawsze razem z okresem dojrzewania. U dorosłych ma często inne przyczyny i inaczej się go prowadzi.',
        status: 'published',
      },
      {
        title: 'Ochrona przeciwsłoneczna: jak czytać oznaczenia na kremach',
        lead: 'SPF, UVA, PA, wodoodporność. Wyjaśniamy, co oznaczają symbole na opakowaniu i na co patrzeć przy wyborze kremu.',
        status: 'published',
        resubmitted: true,
      },
      {
        title: 'Atopowe zapalenie skóry: codzienna pielęgnacja',
        lead: 'W atopowym zapaleniu skóry codzienna pielęgnacja jest równie ważna jak leczenie zaostrzeń. Opisujemy, jak ją zaplanować.',
        status: 'published',
      },
      {
        title: 'Łupież: kiedy to coś więcej niż problem kosmetyczny',
        lead: 'Łuszczenie skóry głowy zwykle mija po zmianie szamponu. Gdy towarzyszy mu zaczerwienienie i świąd, przyczyna może być inna.',
        status: 'published',
      },
      {
        title: 'Pokrzywka: kiedy wysypka wymaga pilnej pomocy',
        lead: 'Swędzące bąble pojawiają się nagle i często same znikają. Są jednak objawy, przy których trzeba działać od razu.',
        status: 'rejected',
      },
    ],
  },
  {
    name: 'Układ nerwowy',
    specialization: 'neurologia',
    tags: ['migrena', 'sen', 'stres'],
    sections: [
      {
        heading: 'Objawy alarmowe',
        text: 'Nagły, bardzo silny ból głowy, zaburzenia mowy, opadnięcie kącika ust albo osłabienie jednej strony ciała wymagają natychmiastowego wezwania pomocy. W takich sytuacjach liczy się czas.',
      },
      {
        heading: 'Dzienniczek objawów',
        text: 'Zapisywanie, kiedy pojawia się dolegliwość, jak długo trwa i co ją poprzedziło, bardzo pomaga neurologowi. Często dopiero kilka tygodni notatek pokazuje powtarzający się wzór.',
      },
      {
        heading: 'Jakie badania może zlecić neurolog',
        text: 'Podstawą jest badanie neurologiczne w gabinecie. W razie potrzeby lekarz kieruje na rezonans, tomografię, EEG albo badanie przewodnictwa nerwowego.',
      },
    ],
    checklist: {
      heading: 'O czym opowiedzieć lekarzowi',
      items: [
        'kiedy objawy pojawiły się pierwszy raz',
        'jak często wracają i ile trwają',
        'co pomaga, a co nasila dolegliwości',
        'jakie leki przyjmujesz doraźnie i na stałe',
      ],
    },
    articles: [
      {
        title: 'Ból głowy: kiedy warto zrobić badania?',
        lead: 'Większość bólów głowy nie wymaga badań obrazowych. Opisujemy rodzaje bólu, które warto skonsultować z neurologiem.',
        status: 'published',
      },
      {
        title: 'Migrena z aurą: jak rozpoznać zapowiedź napadu',
        lead: 'Błyski przed oczami, mrowienie dłoni czy trudność w znalezieniu słowa mogą zapowiadać napad migreny. Wyjaśniamy, czym jest aura.',
        status: 'published',
      },
      {
        title: 'Drętwienie rąk w nocy: najczęstsze przyczyny',
        lead: 'Budzisz się ze zdrętwiałymi palcami? Często winna jest pozycja snu, ale czasem objaw wskazuje na ucisk nerwu.',
        status: 'published',
      },
      {
        title: 'Zawroty głowy: co powiedzieć lekarzowi',
        lead: 'Zawroty głowy to objaw, pod którym pacjenci rozumieją bardzo różne odczucia. Dokładny opis bardzo ułatwia diagnozę.',
        status: 'in_review',
      },
      {
        title: 'Higiena snu: jak sen wpływa na układ nerwowy',
        lead: 'Niewyspanie pogarsza koncentrację, nastrój i częstość bólów głowy. Kilka stałych nawyków poprawia jakość snu.',
        status: 'published',
      },
    ],
  },
  {
    name: 'Hormony',
    specialization: 'endokrynologia',
    tags: ['tarczyca', 'cukrzyca', 'dieta'],
    sections: [
      {
        heading: 'Objawy, które łatwo zrzucić na zmęczenie',
        text: 'Zaburzenia hormonalne rozwijają się często powoli. Senność, zmiany masy ciała, wypadanie włosów czy uczucie zimna łatwo przypisać przepracowaniu, dlatego warto o nich wspomnieć lekarzowi.',
      },
      {
        heading: 'Badania na start',
        text: 'Podstawowe badania, takie jak TSH czy glukoza na czczo, można wykonać na skierowanie lekarza rodzinnego. Wynik interpretuje się zawsze razem z objawami i wcześniejszymi pomiarami.',
      },
      {
        heading: 'Kontrola u endokrynologa',
        text: 'Choroby hormonalne zwykle wymagają regularnych kontroli. Lekarz sprawdza wyniki, pyta o samopoczucie i w razie potrzeby zmienia plan leczenia.',
      },
    ],
    checklist: {
      heading: 'Przed badaniem hormonów',
      items: [
        'zapytaj, czy badanie trzeba wykonać na czczo',
        'ustal, o jakiej porze dnia pobrać krew',
        'powiedz o przyjmowanych suplementach, zwłaszcza z biotyną',
        'zabierz poprzednie wyniki do porównania',
      ],
    },
    articles: [
      {
        title: 'Niedoczynność tarczycy: objawy, które łatwo przeoczyć',
        lead: 'Niedoczynność tarczycy rozwija się powoli i daje mało charakterystyczne objawy. Wiele osób przez lata uważa je za zwykłe zmęczenie.',
        status: 'published',
      },
      {
        title: 'Stan przedcukrzycowy: co oznacza wynik glukozy na czczo',
        lead: 'Wynik glukozy nieco powyżej normy nie oznacza jeszcze cukrzycy. To sygnał, że warto przyjrzeć się nawykom i powtórzyć badanie.',
        status: 'published',
        resubmitted: true,
      },
      {
        title: 'Hashimoto: jak wygląda kontrola u endokrynologa',
        lead: 'Hashimoto to najczęstsza przyczyna niedoczynności tarczycy. Opisujemy, jak przebiegają wizyty kontrolne i jakie badania się powtarza.',
        status: 'published',
      },
      {
        title: 'Nadczynność tarczycy: jak się objawia',
        lead: 'Kołatanie serca, drżenie rąk i chudnięcie mimo dobrego apetytu mogą wskazywać na nadczynność tarczycy.',
        status: 'published',
      },
      {
        title: 'Hormony a zmęczenie: kiedy zbadać poziom TSH',
        lead: 'Przewlekłe zmęczenie ma wiele przyczyn. Wyjaśniamy, w jakich sytuacjach lekarz zleca badanie hormonów tarczycy.',
        status: 'draft',
      },
      {
        title: 'Insulinooporność: czym jest i jak się ją rozpoznaje',
        lead: 'O insulinooporności dużo się mówi, ale nie zawsze trafnie. Opisujemy, co oznacza to pojęcie i jakie badania ją potwierdzają.',
        status: 'published',
      },
    ],
  },
  {
    name: 'Zdrowie psychiczne',
    specialization: 'psychiatria',
    tags: ['depresja', 'stres', 'sen'],
    sections: [
      {
        heading: 'Kiedy szukać pomocy',
        text: 'Jeśli obniżony nastrój, lęk albo bezsenność trwają dłużej niż dwa tygodnie i utrudniają codzienne życie, warto porozmawiać ze specjalistą. Do psychiatry nie potrzeba skierowania. Myśli samobójcze to sytuacja, w której pomocy szuka się od razu.',
      },
      {
        heading: 'Jak wspierać bliską osobę',
        text: 'Najbardziej pomaga spokojna rozmowa bez oceniania i dawania prostych rad. Można zaproponować wspólne umówienie wizyty albo pójście na nią razem.',
      },
      {
        heading: 'Psychiatra, psycholog, psychoterapeuta',
        text: 'Psychiatra jest lekarzem, stawia diagnozę i może włączyć leczenie farmakologiczne. Psycholog i psychoterapeuta prowadzą rozmowy i terapię. Często najlepsze efekty daje połączenie obu form pomocy.',
      },
    ],
    checklist: {
      heading: 'Przed pierwszą wizytą',
      items: [
        'zanotuj, od kiedy czujesz się gorzej',
        'opisz, jak wyglądają Twój sen i apetyt',
        'spisz leki, które przyjmujesz',
        'pomyśl, czego oczekujesz od wizyty',
      ],
    },
    articles: [
      {
        title: 'Depresja: objawy inne niż smutek',
        lead: 'Depresja nie zawsze wygląda jak smutek. Często objawia się zmęczeniem, drażliwością, problemami ze snem i utratą zainteresowań.',
        status: 'published',
      },
      {
        title: 'Stres przewlekły: jak wpływa na ciało',
        lead: 'Długotrwały stres odbija się nie tylko na nastroju. Może dawać bóle głowy, kłopoty z trawieniem i obniżoną odporność.',
        status: 'published',
      },
      {
        title: 'Jak przygotować się do pierwszej wizyty u psychiatry',
        lead: 'Pierwsza wizyta u psychiatry to przede wszystkim rozmowa. Podpowiadamy, czego się spodziewać i co warto wcześniej przemyśleć.',
        status: 'published',
      },
      {
        title: 'Napady paniki: co dzieje się w organizmie',
        lead: 'Napad paniki przychodzi nagle i bywa mylony z zawałem. Wyjaśniamy, skąd biorą się jego objawy.',
        status: 'rejected',
      },
      {
        title: 'Wypalenie zawodowe a depresja: czym się różnią',
        lead: 'Wypalenie i depresja mają wspólne objawy, ale nie są tym samym. Opisujemy, po czym je rozróżnić i kiedy szukać pomocy.',
        status: 'published',
      },
    ],
  },
  {
    name: 'Badania laboratoryjne',
    specialization: null,
    tags: ['badania krwi', 'cholesterol', 'profilaktyka', 'cukrzyca'],
    sections: [
      {
        heading: 'Jak się przygotować',
        text: 'Do większości badań krwi zgłasza się rano, na czczo, po spokojnym wieczorze bez alkoholu i intensywnego treningu. Wodę zwykle można pić. Dokładne zasady podaje laboratorium.',
      },
      {
        heading: 'Jak czytać wynik',
        text: 'Normy na wydruku zależą od laboratorium i metody badania. Pojedynczy wynik nieco poza zakresem nie musi oznaczać choroby, dlatego zawsze ocenia go lekarz, znając objawy i poprzednie wyniki.',
      },
      {
        heading: 'Jak często się badać',
        text: 'Częstotliwość badań zależy od wieku, chorób przewlekłych i zaleceń lekarza. Osoby zdrowe zwykle wykonują podstawowy zestaw badań raz w roku przy okazji wizyty kontrolnej.',
      },
    ],
    checklist: {
      heading: 'W dniu badania',
      items: [
        'przyjdź rano, najlepiej przed dziewiątą',
        'zabierz skierowanie i dokument tożsamości',
        'powiedz o lekach przyjmowanych rano',
        'po pobraniu zjedz coś i odpocznij chwilę',
      ],
    },
    articles: [
      {
        title: 'Jak przygotować się do badania krwi',
        lead: 'Kilka prostych zasad sprawia, że wynik badania krwi jest wiarygodny. Opisujemy, czego unikać dzień przed pobraniem.',
        status: 'published',
      },
      {
        title: 'Morfologia krwi: co oznaczają skróty na wyniku',
        lead: 'WBC, RBC, HGB, PLT. Wyjaśniamy, co kryje się pod skrótami na wydruku morfologii i co mówią o organizmie.',
        status: 'published',
      },
      {
        title:
          'Morfologia, lipidogram, glukoza na czczo, TSH i próby wątrobowe: jak przygotować się do badań laboratoryjnych, żeby wyniki były wiarygodne i dało się je porównać z poprzednimi',
        lead: 'Gdy robisz kilka badań naraz, zasady przygotowania się sumują. Zebraliśmy je w jednym miejscu.',
        status: 'published',
        resubmitted: true,
      },
      {
        title: 'Badanie moczu: jak prawidłowo pobrać próbkę',
        lead: 'Źle pobrana próbka moczu to częsty powód powtarzania badania. Wyjaśniamy, jak zrobić to dobrze za pierwszym razem.',
        status: 'published',
      },
      {
        title: 'CRP i OB: co mówią wskaźniki stanu zapalnego',
        lead: 'CRP i OB rosną w wielu chorobach, nie tylko w infekcjach. Opisujemy, czym się różnią i jak lekarz je interpretuje.',
        status: 'in_review',
      },
      {
        title: 'Witamina D: kiedy warto ją oznaczyć',
        lead: 'Niedobór witaminy D jest w Polsce częsty, zwłaszcza zimą. Wyjaśniamy, komu lekarz zleca to badanie.',
        status: 'published',
      },
    ],
  },
  {
    name: 'Zdrowie w podróży',
    specialization: null,
    tags: [],
    sections: [],
    checklist: { heading: '', items: [] },
    articles: [],
  },
]

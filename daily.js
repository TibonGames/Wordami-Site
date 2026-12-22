// Wordami – plansza dnia w przeglądarce: interfejs, sterowanie, wynik, udostępnianie, zachęta do aplikacji. Teksty PL/EN poniżej
// (UK/RO – po przeglądzie tekstów; do tego czasu i18n.js pokazuje EN). Logika bez UI: daily-core.js. Opis: Docs/AI/WEB_DAILY.md.
// Bez analityki i zewnętrznych skryptów; stan gracza tylko w localStorage tej przeglądarki. Słowa gracza nigdzie nie są wysyłane.
"use strict";

(function () {
  const PACKAGE = "com.MerryMothGames.Wordami";
  const STORE_KEY = "wordami.daily.v1";
  const HISTORY_KEY = "wordami.daily.history";   // numery, daty i układy plansz (w tle – „może się kiedyś przyda”)
  const BOARD_LANG_KEY = "wordami.daily.board";
  const NICK_KEY = "wordami.daily.nick";
  const CHALLENGE_KEY = "wordami.daily.challenge";  // ostatnie wyzwanie z linku: { key: "<język>:<nr>", entries }
  const PID_KEY = "wordami.daily.pid";             // losowy identyfikator przeglądarki dla grupy dnia (bez kont)
  const GROUPS_KEY = "wordami.daily.groups";        // grupy, do których należę: [{ code, name, lang }]
  const GROUP_SEL_KEY = "wordami.daily.groupSel";   // ostatnio oglądana grupa
  const GROUP_POSTED_KEY = "wordami.daily.groupPosted";  // „<język>:<nr>” – wynik dnia już wysłany do tabel grup
  const GROUP_POLL_MS = 45000;
  const REAL_MIN = 50;                              // od tylu prawdziwych wyników dnia porównanie bez botów (WEB_DAILY.md §4k)
  const SID_KEY = "wordami.daily.sid";             // losowy identyfikator nadawcy w linku „Udostępnij wynik” (&s=) – żeby nie porównywać się ze sobą
  const ACH_KEY = "wordami.daily.ach";              // zdobyte osiągnięcia: { id: "RRRR-MM-DD" }
  const ACH_FLAGS_KEY = "wordami.daily.achFlags";   // zdarzenia do osiągnięć: { shared, group, duelWins }
  const HIST_UNPLAYED_KEY = "wordami.daily.histUnplayed";  // „1”/„0” po zmianie przez gracza; brak = reguła domyślna
  const SOUND_KEY = "wordami.daily.sound";
  const VIBRATE_KEY = "wordami.daily.vibrate";    // „off” = bez wibracji przy literach (przycisk tylko na telefonach)
  const TAP_HINT_KEY = "wordami.daily.tapHintNever";
  const DESIGN_KEY = "wordami.daily.design";      // wybrane warianty wyglądu ekranów (przełącznik z ?debug)
  const DESIGN_VARIANTS = ["a", "b", "c", "d"];
  // skórki kostek (style w daily.css „SKÓRKI KOSTEK”; kolejność = nazwy w tekście „skins”)
  const SKINS = ["brand", "blue", "neon", "kenney-blue", "kenney-box", "kenney-brown", "kenney-marble", "kenney-metal", "kenney-solid",
    "kenney-wood", "kenney-yellow"];
  const HOLD_MS = 1000;
  const SHUFFLE_MS = 120;                         // jak GridVisual.letterShuffleInterval w grze (0,12 s)
  const WARN_MS = 15000;                          // od tylu ms do końca linia czasu wokół planszy jest pomarańczowa
  const FLASH_MS = 1500;                          // tyle widać zaakceptowane / odrzucone słowo i „+N” przy punktach
  const MISSED_MIN_LEN = 4, MISSED_SHOWN = 3;
  const STREAK_MILESTONES = [3, 7, 14, 30, 50, 100, 365];
  const BOARD_LANG_NAMES = { pl: "PL", en: "EN", uk: "UK", ro: "RO" };
  const ORDER = ["pl", "en", "uk", "ro"];

  const TEXT = {
    pl: {
      pageTitle: "Wordami – plansza dnia",
      getApp: "Pobierz aplikację",
      loading: "Wczytywanie planszy…",
      loadError: "Nie udało się wczytać planszy. Sprawdź połączenie i odśwież stronę.",
      noBoard: "Plansza na dziś jeszcze nie jest gotowa. Wróć niedługo!",
      introTitle: "Plansza dnia",
      introTitleGame: "Plansza dnia · gra {g} z {count}",
      sizeLabel: "Rozmiar planszy: {size}×{size}",
      timeLabel: "Czas rundy: {time}",
      boardLang: "Słownik:",
      howTo: "Jak grać",
      rule1: "Układaj słowa *przeciągając* palcem lub myszą po sąsiednich kostkach z literami – także *po skosie*.",
      rule2: "Słowo ma *co najmniej {min} litery*",
      rule3: "Każdej *kostki* możesz użyć tylko *raz* w danym słowie.",
      rule4: "*Dłuższe słowa* dają więcej punktów.",
      scoringShow: "– zobacz punktację –",
      scoringHide: "– ukryj punktację –",
      scoringLetters: "Litery",
      scoringPoints: "Punkty",
      ruleMulti: "Dziś *{count} plansze* – liczy się *suma punktów*.",
      startButton: "Graj",
      nextGameButton: "Następna plansza",
      soFar: "Dotychczas: {score} pkt",
      friendSame: "Znajomy zagrał już tę planszę. Pobijesz jego wynik?",
      friendOther: "Ten link dotyczył planszy z innego dnia – dziś czeka nowa.",
      go: "Start!",
      gameOf: "gra {g}/{count}",
      already: "już było",
      holdToFinish: "Przytrzymaj, aby zakończyć",
      sound: "Dźwięk",
      vibration: "Wibracje",
      foundWordsTitle: "Znalezione słowa",
      tapHint: "Słowa najwygodniej układa się, przeciągając palcem lub myszą po literach bez odrywania.",
      tapHintNever: "Nie pokazuj ponownie",
      close: "Zamknij",
      timeUp: "CZAS MINĄŁ!",
      dayDone: "PLANSZA DNIA ZALICZONA",
      resultTitle: "Plansza dnia",
      points: "{score} pkt",
      words_one: "{count} słowo", words_few: "{count} słowa", words_many: "{count} słów",
      longest: "najdłuższe: {word}",
      breakdown: "Gra {g} ({size}×{size}): {score} pkt",
      statsTitle: "Garść statystyk o planszy",
      myStatsTitle: "Twoje statystyki",
      boardWords: "Słów na planszy: {n}",
      lenCount: "Słów",
      tScore: "Wynik",
      tWords: "Znalezione słowa",
      tWordsVal: "{found} z {total}",
      tPctMax: "Punkty z maksimum",
      tLongest: "Najdłuższe słowo",
      tBetter: "Lepiej niż",
      tBetterVal: "{pct}% wyników",
      tPctWords: "Odsetek słów planszy",
      statsToday: "Dziś",
      statsAll: "Ogólne",
      lengthsTitle: "Słowa według długości",
      lenHead: "Litery",
      lenFound: "Twoje",
      lenTotal: "Na planszy",
      statDays: "Rozegrane dni",
      statBestStreak: "Najdłuższa seria",
      statAvg: "Średni wynik",
      statBest: "Najlepszy wynik",
      statMostWords: "Najwięcej słów na planszy",
      statTotalWords: "Wszystkie znalezione słowa",
      statLongest: "Najdłuższe słowo",
      statBestPct: "Najlepszy odsetek słów planszy",
      achTitle: "Osiągnięcia",
      achCount: "{n} z {total}",
      achNew: "Nowe osiągnięcie: {list}",
      achGot: "Zdobyte {date}",
      ach_first: "Pierwsza plansza", ach_first_d: "Rozegraj planszę dnia.",
      ach_days10: "Stały bywalec", ach_days10_d: "Zagraj w 10 różnych dniach.",
      ach_days50: "Weteran", ach_days50_d: "Zagraj w 50 różnych dniach.",
      ach_streak3: "Rozgrzewka", ach_streak3_d: "Graj 3 dni z rzędu.",
      ach_streak7: "Tydzień w formie", ach_streak7_d: "Graj 7 dni z rzędu.",
      ach_streak30: "Niezłomny", ach_streak30_d: "Graj 30 dni z rzędu.",
      ach_score150: "Dobry start", ach_score150_d: "Zdobądź 150 pkt na planszy dnia.",
      ach_score300: "Łowca punktów", ach_score300_d: "Zdobądź 300 pkt na planszy dnia.",
      ach_score500: "Mistrz planszy", ach_score500_d: "Zdobądź 500 pkt na planszy dnia.",
      ach_words10: "Dziesiątka", ach_words10_d: "Znajdź 10 słów na planszy dnia.",
      ach_words20: "Słowotok", ach_words20_d: "Znajdź 20 słów na planszy dnia.",
      ach_words30: "Chodzący słownik", ach_words30_d: "Znajdź 30 słów na planszy dnia.",
      ach_long6: "Długie słowo", ach_long6_d: "Ułóż słowo z co najmniej 6 liter.",
      ach_long8: "Ośmiornica", ach_long8_d: "Ułóż słowo z co najmniej 8 liter.",
      ach_pct10: "Co dziesiąte słowo", ach_pct10_d: "Znajdź 10% słów planszy.",
      ach_pct20: "Przeczesana plansza", ach_pct20_d: "Znajdź 20% słów planszy.",
      ach_group: "Drużyna", ach_group_d: "Załóż grupę dnia albo do niej dołącz.",
      ach_share: "Posłaniec", ach_share_d: "Udostępnij swój wynik.",
      ach_duel: "Pojedynek wygrany", ach_duel_d: "Pobij wynik znajomego z udostępnionego linku.",
      ach_polyglot: "Poliglota", ach_polyglot_d: "Tego samego dnia zagraj plansze w dwóch językach.",
      missedTitle: "Najdłuższe, które umknęły:",
      missedNone: "Żadne dłuższe słowo nie umknęło – brawo!",
      betterThan: "Lepiej niż {pct}% wyników dnia",
      you: "Ty",
      histLabel: "Rozkład wyników dnia",
      botsNote: "Do czasu zebrania wyników graczy porównanie obejmuje wyniki symulowane.",
      realNote: "Liczba graczy na tej planszy: {n}",
      shareButton: "Udostępnij wynik",
      shareHead: "Wordami – plansza dnia {date}",
      shareHeadMulti: "Wordami – {count} plansze dnia {date}",
      shareScore: "{score} pkt · {words}",
      shareCta: "Pobijesz mój wynik na tej samej planszy? {url}",
      shareCtaMulti: "Pobijesz mój wynik na tych samych planszach? {url}",
      nickLabel: "Twój pseudonim (opcjonalnie)",
      nickPlaceholder: "np. Ola",
      anon: "Anonim",
      friendsTitle: "Znajomi",
      groupTitle: "Grupa",
      groupIntro: "Porównuj wyniki ze znajomymi każdego dnia – bez zakładania kont!\nZałóż grupę i wyślij link – każdy, kto zagra, pojawi się we wspólnej tabeli",
      groupNamePlaceholder: "Nazwa grupy, np. Rodzina",
      groupCreate: "Załóż grupę",
      groupNew: "+ Nowa grupa",
      groupInvite: "Zaproś do grupy",
      groupLeave: "Opuść grupę",
      groupLeaveConfirm: "Opuścić grupę „{name}”?",
      groupKick: "Usuń z grupy",
      groupKickConfirm: "Usunąć {nick} z grupy?",
      groupToday: "Dziś",
      groupWeek: "Tydzień",
      groupNoScore: "dziś jeszcze bez wyniku",
      groupStreak: "seria: {days}",
      groupEmpty: "Na razie tylko Ty – zaproś znajomych.",
      groupOtherLang: "Ta grupa porównuje wyniki z planszy {lang}.",
      groupCreated: "Grupa założona – zaproś znajomych.",
      groupInviteText: "Dołącz do mojej grupy „{name}” w Wordami (słownik: {lang}) – jedna plansza słów dziennie i wspólna tabela wyników: {url}",
      groupLang: "Słownik: {lang}",
      groupLangTitle: "Grupa porównuje wyniki z plansz dnia ze słownikiem: {lang}",
      groupCreateLang: "Grupa będzie porównywać plansze ze słownikiem: {lang} (jak teraz wybrany). Język grupy nie zmienia się później.",
      lang_pl: "polski", lang_en: "angielski", lang_uk: "ukraiński", lang_ro: "rumuński",
      groupInviteCopied: "Skopiowano link do grupy – wklej go znajomym.",
      groupInvited: "Zaproszenie do grupy „{name}” (słownik: {lang}) – zagraj planszę dnia, a Twój wynik trafi do tabeli grupy.",
      groupJoined: "Dołączono do grupy „{name}”.",
      groupNotFound: "Nie znaleziono tej grupy – może została usunięta. Planszę dnia możesz zagrać i tak.",
      groupFull: "Ta grupa jest już pełna (50 osób).",
      groupError: "Nie udało się połączyć z serwerem grup. Spróbuj za chwilę.",
      groupBadName: "Wybierz inną nazwę grupy.",
      groupBadNick: "Ten pseudonim jest niedozwolony – w tabelach pokażemy „Anonim”.",
      groupLimit: "Masz już 10 założonych grup – to limit.",
      challengeIntro: "Wynik znajomego – {nick}: {score}. Pobijesz go?",
      challengeVs: "Ty: {me} · {nick}: {score}",
      challengeHint: "Wyślij wynik z siatką bez spoilerów – znajomy zagra tę samą planszę i zobaczy Twoje punkty.",
      groupIntroFriend: "{nick} i inni znajomi mogą porównywać się z Tobą codziennie: załóż grupę i wyślij im link – każdy, kto zagra, trafi do wspólnej tabeli: dziś, tydzień i seria.",
      challengeYou: "(Ty)",
      totalDays: "Rozegrane dni: {days}",
      streakFresh: "Nowa seria – Twój rekord to {days}.",
      copied: "Skopiowano do schowka – wklej znajomym wynik z linkiem.",
      copyFailed: "Skopiuj ten tekst i wyślij znajomym:",
      appTitle: "Masz ochotę na kolejną rundę?",
      appBody: "W aplikacji Wordami grasz bez limitu: tryby Klasyczny, Blitz, Mega i gra własna, mecze ze znajomymi, poziomy i rekordy.",
      playButton: "Pobierz z Google Play",
      androidOnly: "Wordami jest na razie dostępne tylko na Androida.",
      inAppBrowser: "Nic się nie dzieje? Otwórz ten link w przeglądarce (menu ⋮ → Otwórz w przeglądarce).",
      nextBoardLabel: "Nowa plansza za",
      days_one: "{count} dzień", days_few: "{count} dni", days_many: "{count} dni",
      streak: "Seria: {days}",
      streakNow: "{days} z rzędu",
      streakNone: "Zagraj dziś, by zacząć serię",
      bestStreak: "Najdłuższa seria: {days}",
      historyPrev: "Poprzednie plansze",
      historyMore: "Zagraj więcej dni, a pojawi się tu więcej plansz.",
      achShowAll: "Pokaż wszystkie (jeszcze {n})",
      achShowLess: "Zwiń",
      historyEmpty: "Tu pojawią się Twoje wyniki z kolejnych dni.",
      historyItem: "{date}",
      historyShowUnplayed: "Pokaż też nierozegrane",
      historyOnlyUnplayed: "Nie ma jeszcze zagranych plansz – zaznacz „Pokaż też nierozegrane”.",
      notPlayed: "nierozegrana",
      historyFound: "Twoje słowa:",
      historyNoWords: "Szczegóły słów są pamiętane przez 40 dni.",
      historySample: "(przykład)",
      streakApp: "{days} z rzędu! Aplikacja zapisuje Twoje rekordy tygodnia, miesiąca i roku.",
      otherLang: "Zagraj też planszę dnia w innym języku:",
      privacyLink: "Polityka prywatności",
      deleteLink: "Usuwanie konta",
      contactLink: "Kontakt",
      dictionaries: "Słowniki",
      dictUk: "ukraiński",
      dictRo: "rumuński",
      debugReset: "Debug: zagraj tę planszę jeszcze raz",
      designTitle: "Warianty wyglądu (debug)",
      designIntro: "Przed rundą",
      designPlay: "Runda",
      designResult: "Wynik",
      designSkin: "Kostki",
      skins: "Marka (białe) | Niebieskie jak w aplikacji | Ciemne neonowe | Kenney: niebieskie | Kenney: skrzynka | Kenney: brązowe | Kenney: marmur | Kenney: metal | Kenney: żółte | Kenney: drewno | Kenney: żółta ramka",
      designLegend: "A – niebieskie panele · B – same ramki · C – granat z pomarańczowym akcentem · D – fiolet jak lobby w grze. Wybór działa tylko w tej przeglądarce."
    },
    en: {
      pageTitle: "Wordami – daily board",
      getApp: "Get the app",
      loading: "Loading the board…",
      loadError: "Couldn't load the board. Check your connection and refresh the page.",
      noBoard: "Today's board isn't ready yet. Come back soon!",
      introTitle: "Daily board",
      introTitleGame: "Daily board · game {g} of {count}",
      sizeLabel: "Board size: {size}×{size}",
      timeLabel: "Round time: {time}",
      boardLang: "Dictionary:",
      howTo: "How to play",
      rule1: "Make words by *dragging* your finger or mouse across neighbouring letter tiles – *diagonals* count too.",
      rule2: "A word has *at least {min} letters*",
      rule3: "You can use each *tile* only *once* in a given word.",
      rule4: "*Longer words* score more points.",
      scoringShow: "– see scoring –",
      scoringHide: "– hide scoring –",
      scoringLetters: "Letters",
      scoringPoints: "Points",
      ruleMulti: "*{count} boards* today – your *total* counts.",
      startButton: "Play",
      nextGameButton: "Next board",
      soFar: "So far: {score} pts",
      friendSame: "A friend has played this board. Can you beat their score?",
      friendOther: "That link was for a board from another day – a new one is waiting today.",
      go: "Go!",
      gameOf: "game {g}/{count}",
      already: "already found",
      holdToFinish: "Hold to finish",
      sound: "Sound",
      vibration: "Vibration",
      foundWordsTitle: "Found words",
      tapHint: "Words are easiest to make by dragging your finger or mouse across the letters without lifting it.",
      tapHintNever: "Don't show again",
      close: "Close",
      timeUp: "TIME'S UP!",
      dayDone: "DAILY BOARD COMPLETE",
      resultTitle: "Daily board",
      points: "{score} pts",
      words_one: "{count} word", words_other: "{count} words",
      longest: "longest: {word}",
      breakdown: "Game {g} ({size}×{size}): {score} pts",
      statsTitle: "A few stats about the board",
      myStatsTitle: "Your stats",
      boardWords: "Words on the board: {n}",
      lenCount: "Words",
      tScore: "Score",
      tWords: "Words found",
      tWordsVal: "{found} of {total}",
      tPctMax: "Share of max points",
      tLongest: "Longest word",
      tBetter: "Better than",
      tBetterVal: "{pct}% of scores",
      tPctWords: "Share of the board's words",
      statsToday: "Today",
      statsAll: "Overall",
      lengthsTitle: "Words by length",
      lenHead: "Letters",
      lenFound: "Yours",
      lenTotal: "On the board",
      statDays: "Days played",
      statBestStreak: "Longest streak",
      statAvg: "Average score",
      statBest: "Best score",
      statMostWords: "Most words on a board",
      statTotalWords: "All words found",
      statLongest: "Longest word",
      statBestPct: "Best share of the board's words",
      achTitle: "Achievements",
      achCount: "{n} of {total}",
      achNew: "New achievement: {list}",
      achGot: "Unlocked {date}",
      ach_first: "First board", ach_first_d: "Play a daily board.",
      ach_days10: "Regular", ach_days10_d: "Play on 10 different days.",
      ach_days50: "Veteran", ach_days50_d: "Play on 50 different days.",
      ach_streak3: "Warming up", ach_streak3_d: "Play 3 days in a row.",
      ach_streak7: "Week on fire", ach_streak7_d: "Play 7 days in a row.",
      ach_streak30: "Unstoppable", ach_streak30_d: "Play 30 days in a row.",
      ach_score150: "Good start", ach_score150_d: "Score 150 points on a daily board.",
      ach_score300: "Point hunter", ach_score300_d: "Score 300 points on a daily board.",
      ach_score500: "Board master", ach_score500_d: "Score 500 points on a daily board.",
      ach_words10: "Ten words", ach_words10_d: "Find 10 words on a daily board.",
      ach_words20: "Word flood", ach_words20_d: "Find 20 words on a daily board.",
      ach_words30: "Walking dictionary", ach_words30_d: "Find 30 words on a daily board.",
      ach_long6: "Long word", ach_long6_d: "Make a word of at least 6 letters.",
      ach_long8: "Octopus", ach_long8_d: "Make a word of at least 8 letters.",
      ach_pct10: "One in ten", ach_pct10_d: "Find 10% of the board's words.",
      ach_pct20: "Board sweeper", ach_pct20_d: "Find 20% of the board's words.",
      ach_group: "Team player", ach_group_d: "Start a daily group or join one.",
      ach_share: "Messenger", ach_share_d: "Share your score.",
      ach_duel: "Duel won", ach_duel_d: "Beat a friend's score from a shared link.",
      ach_polyglot: "Polyglot", ach_polyglot_d: "Play boards in two languages on the same day.",
      missedTitle: "Longest words you missed:",
      missedNone: "You didn't miss any longer word – well done!",
      betterThan: "Better than {pct}% of today's scores",
      you: "You",
      histLabel: "Today's score distribution",
      botsNote: "Until we've collected enough player scores, the comparison includes simulated results.",
      realNote: "Players on this board today: {n}",
      shareButton: "Share score",
      shareHead: "Wordami – daily board {date}",
      shareHeadMulti: "Wordami – {count} daily boards {date}",
      shareScore: "{score} pts · {words}",
      shareCta: "Can you beat my score on the same board? {url}",
      shareCtaMulti: "Can you beat my score on the same boards? {url}",
      nickLabel: "Your nickname (optional)",
      nickPlaceholder: "e.g. Alex",
      anon: "Anonymous",
      friendsTitle: "Friends",
      groupTitle: "Group",
      groupIntro: "Compare scores with your friends every day – no accounts needed!\nStart a group and send the link – everyone who plays will appear in a shared table",
      groupNamePlaceholder: "Group name, e.g. Family",
      groupCreate: "Create group",
      groupNew: "+ New group",
      groupInvite: "Invite to the group",
      groupLeave: "Leave group",
      groupLeaveConfirm: "Leave the group “{name}”?",
      groupKick: "Remove from group",
      groupKickConfirm: "Remove {nick} from the group?",
      groupToday: "Today",
      groupWeek: "This week",
      groupNoScore: "no score yet today",
      groupStreak: "streak: {days}",
      groupEmpty: "Just you so far – invite your friends.",
      groupOtherLang: "This group compares scores on the {lang} board.",
      groupCreated: "Group created – invite your friends.",
      groupInviteText: "Join my group “{name}” in Wordami ({lang} dictionary) – one word board a day and a shared score table: {url}",
      groupLang: "Dictionary: {lang}",
      groupLangTitle: "This group compares daily-board scores with the {lang} dictionary",
      groupCreateLang: "The group will compare boards with the {lang} dictionary (the one selected now). A group's language can't be changed later.",
      lang_pl: "Polish", lang_en: "English", lang_uk: "Ukrainian", lang_ro: "Romanian",
      groupInviteCopied: "Group link copied – paste it to your friends.",
      groupInvited: "You're invited to the group “{name}” ({lang} dictionary) – play the daily board and your score joins the group table.",
      groupJoined: "You joined the group “{name}”.",
      groupNotFound: "That group wasn't found – it may have been deleted. You can still play the daily board.",
      groupFull: "This group is already full (50 people).",
      groupError: "Couldn't reach the group server. Please try again shortly.",
      groupBadName: "Please choose another group name.",
      groupBadNick: "That nickname isn't allowed – tables will show “Anonymous”.",
      groupLimit: "You already have 10 groups – that's the limit.",
      challengeIntro: "Your friend's score – {nick}: {score}. Can you beat it?",
      challengeVs: "You: {me} · {nick}: {score}",
      challengeHint: "Send your score with a spoiler-free grid – your friend plays the same board and sees your points.",
      groupIntroFriend: "{nick} and your other friends can compare scores with you every day: start a group and send them the link – everyone who plays joins a shared table: today, this week and streaks.",
      challengeYou: "(you)",
      totalDays: "Days played: {days}",
      streakFresh: "A fresh streak – your record is {days}.",
      copied: "Copied to clipboard – paste your score and link to friends.",
      copyFailed: "Copy this text and send it to your friends:",
      appTitle: "Fancy another round?",
      appBody: "In the Wordami app you can play as many rounds as you like: Classic, Blitz, Mega and custom games, matches with friends, levels and records.",
      playButton: "Get it on Google Play",
      androidOnly: "Wordami is currently available for Android only.",
      inAppBrowser: "Nothing happens? Open this link in your browser (⋮ menu → Open in browser).",
      nextBoardLabel: "New board in",
      days_one: "{count} day", days_other: "{count} days",
      streak: "Streak: {days}",
      streakNow: "{days} in a row",
      streakNone: "Play today to start a streak",
      bestStreak: "Longest streak: {days}",
      historyPrev: "Previous boards",
      historyMore: "Play more days and more boards will appear here.",
      achShowAll: "Show all ({n} more)",
      achShowLess: "Show less",
      historyEmpty: "Your results from the next days will appear here.",
      historyItem: "{date}",
      historyShowUnplayed: "Show unplayed too",
      historyOnlyUnplayed: "No played boards yet – tick “Show unplayed too”.",
      notPlayed: "not played",
      historyFound: "Your words:",
      historyNoWords: "Word details are kept for 40 days.",
      historySample: "(sample)",
      streakApp: "{days} in a row! The app keeps your weekly, monthly and yearly records.",
      otherLang: "Also play today's board in another language:",
      privacyLink: "Privacy Policy",
      deleteLink: "Account deletion",
      contactLink: "Contact",
      dictionaries: "Dictionaries",
      dictUk: "Ukrainian",
      dictRo: "Romanian",
      debugReset: "Debug: play this board again",
      designTitle: "Design variants (debug)",
      designIntro: "Before the round",
      designPlay: "Round",
      designResult: "Result",
      designSkin: "Tiles",
      skins: "Brand (white) | Blue like the app | Dark neon | Kenney: blue | Kenney: box | Kenney: brown | Kenney: marble | Kenney: metal | Kenney: yellow | Kenney: wood | Kenney: yellow frame",
      designLegend: "A – blue panels · B – frames only · C – navy with orange accent · D – purple like the game lobby. The choice applies to this browser only."
    },
    uk: {
      pageTitle: "Wordami – поле дня",
      getApp: "Завантажити застосунок",
      loading: "Завантаження поля…",
      loadError: "Не вдалося завантажити поле. Перевір з’єднання й онови сторінку.",
      noBoard: "Сьогоднішнє поле ще не готове. Повертайся незабаром!",
      introTitle: "Поле дня",
      introTitleGame: "Поле дня · гра {g} з {count}",
      sizeLabel: "Розмір поля: {size}×{size}",
      timeLabel: "Час раунду: {time}",
      boardLang: "Словник:",
      howTo: "Як грати",
      rule1: "Складай слова, *проводячи* пальцем або мишею по сусідніх кубиках з літерами – також *по діагоналі*.",
      rule2: "Слово має *щонайменше {min} літери*",
      rule3: "Кожен *кубик* можна використати лише *один раз* в одному слові.",
      rule4: "*Довші слова* дають більше очок.",
      scoringShow: "– показати таблицю очок –",
      scoringHide: "– сховати таблицю очок –",
      scoringLetters: "Літери",
      scoringPoints: "Очки",
      ruleMulti: "Сьогодні *{count} поля* – рахується *сума очок*.",
      startButton: "Грати",
      nextGameButton: "Наступне поле",
      soFar: "Поки що: {score} очк.",
      friendSame: "Друг уже зіграв це поле. Поб’єш його результат?",
      friendOther: "Це посилання було на поле з іншого дня – сьогодні чекає нове.",
      go: "Старт!",
      gameOf: "гра {g}/{count}",
      already: "уже було",
      holdToFinish: "Утримуй, щоб завершити",
      sound: "Звук",
      vibration: "Вібрація",
      foundWordsTitle: "Знайдені слова",
      tapHint: "Слова найзручніше складати, проводячи пальцем або мишею по літерах без відриву.",
      tapHintNever: "Більше не показувати",
      close: "Закрити",
      timeUp: "ЧАС ВИЙШОВ!",
      dayDone: "ПОЛЕ ДНЯ ЗІГРАНО",
      resultTitle: "Поле дня",
      points: "{score} очк.",
      words_one: "{count} слово",
      words_few: "{count} слова",
      words_many: "{count} слів",
      words_other: "{count} слова",
      longest: "найдовше: {word}",
      breakdown: "Гра {g} ({size}×{size}): {score} очк.",
      statsTitle: "Трохи статистики про поле",
      myStatsTitle: "Твоя статистика",
      boardWords: "Слів на полі: {n}",
      lenCount: "Слів",
      tScore: "Результат",
      tWords: "Знайдені слова",
      tWordsVal: "{found} з {total}",
      tPctMax: "Очки від максимуму",
      tLongest: "Найдовше слово",
      tBetter: "Краще, ніж",
      tBetterVal: "{pct}% результатів",
      tPctWords: "Частка слів поля",
      statsToday: "Сьогодні",
      statsAll: "Загалом",
      lengthsTitle: "Слова за довжиною",
      lenHead: "Літери",
      lenFound: "Твої",
      lenTotal: "На полі",
      statDays: "Зіграні дні",
      statBestStreak: "Найдовша серія",
      statAvg: "Середній результат",
      statBest: "Найкращий результат",
      statMostWords: "Найбільше слів на полі",
      statTotalWords: "Усі знайдені слова",
      statLongest: "Найдовше слово",
      statBestPct: "Найбільша частка слів поля",
      achTitle: "Досягнення",
      achCount: "{n} з {total}",
      achNew: "Нове досягнення: {list}",
      achGot: "Отримано {date}",
      ach_first: "Перше поле",
      ach_first_d: "Зіграй поле дня.",
      ach_days10: "Завсідник",
      ach_days10_d: "Грай протягом 10 різних днів.",
      ach_days50: "Ветеран",
      ach_days50_d: "Грай протягом 50 різних днів.",
      ach_streak3: "Розминка",
      ach_streak3_d: "Грай 3 дні поспіль.",
      ach_streak7: "Тиждень у формі",
      ach_streak7_d: "Грай 7 днів поспіль.",
      ach_streak30: "Незламний",
      ach_streak30_d: "Грай 30 днів поспіль.",
      ach_score150: "Добрий старт",
      ach_score150_d: "Набери 150 очок на полі дня.",
      ach_score300: "Мисливець за очками",
      ach_score300_d: "Набери 300 очок на полі дня.",
      ach_score500: "Майстер поля",
      ach_score500_d: "Набери 500 очок на полі дня.",
      ach_words10: "Десятка",
      ach_words10_d: "Знайди 10 слів на полі дня.",
      ach_words20: "Словопад",
      ach_words20_d: "Знайди 20 слів на полі дня.",
      ach_words30: "Ходячий словник",
      ach_words30_d: "Знайди 30 слів на полі дня.",
      ach_long6: "Довге слово",
      ach_long6_d: "Склади слово щонайменше з 6 літер.",
      ach_long8: "Восьминіг",
      ach_long8_d: "Склади слово щонайменше з 8 літер.",
      ach_pct10: "Кожне десяте",
      ach_pct10_d: "Знайди 10% слів поля.",
      ach_pct20: "Прочесане поле",
      ach_pct20_d: "Знайди 20% слів поля.",
      ach_group: "Командний гравець",
      ach_group_d: "Створи групу або приєднайся до неї.",
      ach_share: "Гонець",
      ach_share_d: "Поділися своїм результатом.",
      ach_duel: "Дуель виграно",
      ach_duel_d: "Побий результат друга з надісланого посилання.",
      ach_polyglot: "Поліглот",
      ach_polyglot_d: "Того самого дня зіграй поля двома мовами.",
      missedTitle: "Найдовші пропущені слова:",
      missedNone: "Жодного довшого слова не пропущено – чудово!",
      betterThan: "Краще, ніж {pct}% сьогоднішніх результатів",
      you: "Ти",
      histLabel: "Розподіл сьогоднішніх результатів",
      botsNote: "Поки ми не зберемо досить результатів гравців, порівняння містить змодельовані результати.",
      realNote: "Гравців на цьому полі сьогодні: {n}",
      shareButton: "Поділитися результатом",
      shareHead: "Wordami – поле дня {date}",
      shareHeadMulti: "Wordami – {count} поля дня {date}",
      shareScore: "{score} очк. · {words}",
      shareCta: "Поб’єш мій результат на тому самому полі? {url}",
      shareCtaMulti: "Поб’єш мій результат на тих самих полях? {url}",
      nickLabel: "Твій нік (необов’язково)",
      nickPlaceholder: "напр. Оля",
      anon: "Анонім",
      friendsTitle: "Друзі",
      groupTitle: "Група",
      groupIntro: "Порівнюй результати з друзями щодня – без створення акаунтів!\nСтвори групу й надішли посилання – кожен, хто зіграє, з’явиться в спільній таблиці",
      groupNamePlaceholder: "Назва групи, напр. Родина",
      groupCreate: "Створити групу",
      groupNew: "+ Нова група",
      groupInvite: "Запросити до групи",
      groupLeave: "Вийти з групи",
      groupLeaveConfirm: "Вийти з групи «{name}»?",
      groupKick: "Видалити з групи",
      groupKickConfirm: "Видалити {nick} з групи?",
      groupToday: "Сьогодні",
      groupWeek: "Цей тиждень",
      groupNoScore: "сьогодні ще без результату",
      groupStreak: "серія: {days}",
      groupEmpty: "Поки що тільки ти – запроси друзів.",
      groupOtherLang: "Ця група порівнює результати на полях зі словником: {lang}.",
      groupCreated: "Групу створено – запроси друзів.",
      groupInviteText: "Приєднуйся до моєї групи «{name}» у Wordami (словник: {lang}) – одне поле слів щодня і спільна таблиця результатів: {url}",
      groupLang: "Словник: {lang}",
      groupLangTitle: "Ця група порівнює результати полів дня зі словником: {lang}",
      groupCreateLang: "Група порівнюватиме поля зі словником: {lang} (як вибрано зараз). Мову групи згодом змінити не можна.",
      lang_pl: "польський",
      lang_en: "англійський",
      lang_uk: "український",
      lang_ro: "румунський",
      groupInviteCopied: "Посилання на групу скопійовано – встав його друзям.",
      groupInvited: "Запрошення до групи «{name}» (словник: {lang}) – зіграй поле дня, і твій результат потрапить до таблиці групи.",
      groupJoined: "Готово – ти в групі «{name}».",
      groupNotFound: "Цю групу не знайдено – можливо, її видалено. Поле дня можна зіграти й так.",
      groupFull: "Ця група вже заповнена (50 осіб).",
      groupError: "Не вдалося з’єднатися із сервером груп. Спробуй трохи згодом.",
      groupBadName: "Вибери іншу назву групи.",
      groupBadNick: "Такий нік недозволений – у таблицях буде «Анонім».",
      groupLimit: "У тебе вже 10 груп – це максимум.",
      challengeIntro: "Результат друга – {nick}: {score}. Поб’єш його?",
      challengeVs: "Ти: {me} · {nick}: {score}",
      challengeHint: "Надішли результат із сіткою без спойлерів – друг зіграє те саме поле й побачить твої очки.",
      groupIntroFriend: "{nick} та інші друзі можуть щодня порівнювати з тобою результати: створи групу й надішли їм посилання – кожен, хто зіграє, потрапить до спільної таблиці: сьогодні, тиждень і серія.",
      challengeYou: "(ти)",
      totalDays: "Зіграні дні: {days}",
      streakFresh: "Нова серія – твій рекорд: {days}.",
      copied: "Скопійовано – встав друзям результат із посиланням.",
      copyFailed: "Скопіюй цей текст і надішли друзям:",
      appTitle: "Хочеш ще раунд?",
      appBody: "У застосунку Wordami можна грати скільки завгодно: Класика, Бліц, Мега і власна гра, матчі з друзями, рівні та рекорди.",
      playButton: "Завантажити з Google Play",
      androidOnly: "Наразі Wordami доступна лише для Android.",
      inAppBrowser: "Нічого не відбувається? Відкрий це посилання в браузері (меню ⋮ → Відкрити в браузері).",
      nextBoardLabel: "Нове поле через",
      days_one: "{count} день",
      days_few: "{count} дні",
      days_many: "{count} днів",
      days_other: "{count} дня",
      streak: "Серія: {days}",
      streakNow: "{days} поспіль",
      streakNone: "Зіграй сьогодні, щоб почати серію",
      bestStreak: "Найдовша серія: {days}",
      historyPrev: "Попередні поля",
      historyMore: "Грай більше днів – і тут з’явиться більше полів.",
      achShowAll: "Показати всі (ще {n})",
      achShowLess: "Згорнути",
      historyEmpty: "Тут з’являться твої результати з наступних днів.",
      historyItem: "{date}",
      historyShowUnplayed: "Показувати й незіграні",
      historyOnlyUnplayed: "Ще немає зіграних полів – познач «Показувати й незіграні».",
      notPlayed: "не зіграно",
      historyFound: "Твої слова:",
      historyNoWords: "Деталі слів зберігаються 40 днів.",
      historySample: "(приклад)",
      streakApp: "{days} поспіль! У застосунку є тижневі, місячні й річні рекорди.",
      otherLang: "Зіграй сьогоднішнє поле ще й іншою мовою:",
      privacyLink: "Політика конфіденційності",
      deleteLink: "Видалення акаунта",
      contactLink: "Контакт",
      dictionaries: "Словники",
      dictUk: "український",
      dictRo: "румунський"
    },
    ro: {
      pageTitle: "Wordami – tabla zilei",
      getApp: "Descarcă aplicația",
      loading: "Se încarcă tabla…",
      loadError: "Nu s-a putut încărca tabla. Verifică conexiunea și reîncarcă pagina.",
      noBoard: "Tabla de azi nu e gata încă. Revino în curând!",
      introTitle: "Tabla zilei",
      introTitleGame: "Tabla zilei · jocul {g} din {count}",
      sizeLabel: "Mărimea tablei: {size}×{size}",
      timeLabel: "Durata rundei: {time}",
      boardLang: "Dicționar:",
      howTo: "Cum se joacă",
      rule1: "Formează cuvinte *trăgând* cu degetul sau cu mouse-ul peste zarurile vecine cu litere – și *pe diagonală*.",
      rule2: "Un cuvânt are *cel puțin {min} litere*",
      rule3: "Fiecare *zar* poate fi folosit o *singură dată* într-un cuvânt.",
      rule4: "*Cuvintele mai lungi* valorează mai multe puncte.",
      scoringShow: "– vezi punctajul –",
      scoringHide: "– ascunde punctajul –",
      scoringLetters: "Litere",
      scoringPoints: "Puncte",
      ruleMulti: "Azi sunt *{count} table* – contează *totalul punctelor*.",
      startButton: "Joacă",
      nextGameButton: "Tabla următoare",
      soFar: "Până acum: {score} pct.",
      friendSame: "Un prieten a jucat deja această tablă. Poți să-i bați scorul?",
      friendOther: "Linkul era pentru o tablă din altă zi – azi te așteaptă una nouă.",
      go: "Start!",
      gameOf: "jocul {g}/{count}",
      already: "deja găsit",
      holdToFinish: "Ține apăsat pentru a termina",
      sound: "Sunet",
      vibration: "Vibrații",
      foundWordsTitle: "Cuvinte găsite",
      tapHint: "Cuvintele se formează cel mai ușor trăgând cu degetul sau cu mouse-ul peste litere, fără să-l ridici.",
      tapHintNever: "Nu mai afișa",
      close: "Închide",
      timeUp: "TIMPUL A EXPIRAT!",
      dayDone: "TABLA ZILEI E GATA",
      resultTitle: "Tabla zilei",
      points: "{score} pct.",
      words_one: "{count} cuvânt",
      words_few: "{count} cuvinte",
      words_other: "{count} de cuvinte",
      longest: "cel mai lung: {word}",
      breakdown: "Jocul {g} ({size}×{size}): {score} pct.",
      statsTitle: "Câteva statistici despre tablă",
      myStatsTitle: "Statisticile tale",
      boardWords: "Cuvinte pe tablă: {n}",
      lenCount: "Cuvinte",
      tScore: "Scor",
      tWords: "Cuvinte găsite",
      tWordsVal: "{found} din {total}",
      tPctMax: "Din punctajul maxim",
      tLongest: "Cel mai lung cuvânt",
      tBetter: "Mai bun decât",
      tBetterVal: "{pct}% din scoruri",
      tPctWords: "Din cuvintele tablei",
      statsToday: "Azi",
      statsAll: "Total",
      lengthsTitle: "Cuvinte după lungime",
      lenHead: "Litere",
      lenFound: "Ale tale",
      lenTotal: "Pe tablă",
      statDays: "Zile jucate",
      statBestStreak: "Cea mai lungă serie",
      statAvg: "Scor mediu",
      statBest: "Cel mai bun scor",
      statMostWords: "Cele mai multe cuvinte pe o tablă",
      statTotalWords: "Toate cuvintele găsite",
      statLongest: "Cel mai lung cuvânt",
      statBestPct: "Cea mai mare parte din cuvintele tablei",
      achTitle: "Realizări",
      achCount: "{n} din {total}",
      achNew: "Realizare nouă: {list}",
      achGot: "Obținută pe {date}",
      ach_first: "Prima tablă",
      ach_first_d: "Joacă o tablă a zilei.",
      ach_days10: "Obișnuit",
      ach_days10_d: "Joacă în 10 zile diferite.",
      ach_days50: "Veteran",
      ach_days50_d: "Joacă în 50 de zile diferite.",
      ach_streak3: "Încălzire",
      ach_streak3_d: "Joacă 3 zile la rând.",
      ach_streak7: "O săptămână în formă",
      ach_streak7_d: "Joacă 7 zile la rând.",
      ach_streak30: "De neoprit",
      ach_streak30_d: "Joacă 30 de zile la rând.",
      ach_score150: "Început bun",
      ach_score150_d: "Obține 150 de puncte pe tabla zilei.",
      ach_score300: "Vânător de puncte",
      ach_score300_d: "Obține 300 de puncte pe tabla zilei.",
      ach_score500: "Maestrul tablei",
      ach_score500_d: "Obține 500 de puncte pe tabla zilei.",
      ach_words10: "Zece cuvinte",
      ach_words10_d: "Găsește 10 cuvinte pe tabla zilei.",
      ach_words20: "Potop de cuvinte",
      ach_words20_d: "Găsește 20 de cuvinte pe tabla zilei.",
      ach_words30: "Dicționar ambulant",
      ach_words30_d: "Găsește 30 de cuvinte pe tabla zilei.",
      ach_long6: "Cuvânt lung",
      ach_long6_d: "Formează un cuvânt de cel puțin 6 litere.",
      ach_long8: "Caracatița",
      ach_long8_d: "Formează un cuvânt de cel puțin 8 litere.",
      ach_pct10: "Unul din zece",
      ach_pct10_d: "Găsește 10% din cuvintele tablei.",
      ach_pct20: "Tablă scotocită",
      ach_pct20_d: "Găsește 20% din cuvintele tablei.",
      ach_group: "Spirit de echipă",
      ach_group_d: "Creează un grup sau alătură-te unuia.",
      ach_share: "Mesagerul",
      ach_share_d: "Distribuie-ți scorul.",
      ach_duel: "Duel câștigat",
      ach_duel_d: "Bate scorul unui prieten dintr-un link primit.",
      ach_polyglot: "Poliglot",
      ach_polyglot_d: "Joacă în aceeași zi table în două limbi.",
      missedTitle: "Cele mai lungi cuvinte ratate:",
      missedNone: "N-ai ratat niciun cuvânt mai lung – bravo!",
      betterThan: "Mai bun decât {pct}% din scorurile de azi",
      you: "Tu",
      histLabel: "Distribuția scorurilor de azi",
      botsNote: "Până adunăm destule scoruri ale jucătorilor, comparația include rezultate simulate.",
      realNote: "Jucători pe această tablă azi: {n}",
      shareButton: "Distribuie scorul",
      shareHead: "Wordami – tabla zilei {date}",
      shareHeadMulti: "Wordami – {count} table ale zilei {date}",
      shareScore: "{score} pct. · {words}",
      shareCta: "Poți să-mi bați scorul pe aceeași tablă? {url}",
      shareCtaMulti: "Poți să-mi bați scorul pe aceleași table? {url}",
      nickLabel: "Porecla ta (opțional)",
      nickPlaceholder: "ex. Ana",
      anon: "Anonim",
      friendsTitle: "Prieteni",
      groupTitle: "Grup",
      groupIntro: "Compară zilnic scorurile cu prietenii – fără să-ți faci cont!\nCreează un grup și trimite linkul – oricine joacă va apărea în tabelul comun",
      groupNamePlaceholder: "Numele grupului, ex. Familia",
      groupCreate: "Creează grupul",
      groupNew: "+ Grup nou",
      groupInvite: "Invită în grup",
      groupLeave: "Ieși din grup",
      groupLeaveConfirm: "Ieși din grupul „{name}”?",
      groupKick: "Scoate din grup",
      groupKickConfirm: "Scoți jucătorul {nick} din grup?",
      groupToday: "Azi",
      groupWeek: "Săptămâna asta",
      groupNoScore: "încă fără scor azi",
      groupStreak: "serie: {days}",
      groupEmpty: "Deocamdată doar tu – invită-ți prietenii.",
      groupOtherLang: "Acest grup compară scorurile pe tablele cu dicționarul: {lang}.",
      groupCreated: "Grup creat – invită-ți prietenii.",
      groupInviteText: "Intră în grupul meu „{name}” din Wordami (dicționar: {lang}) – o tablă de cuvinte pe zi și un tabel comun de scoruri: {url}",
      groupLang: "Dicționar: {lang}",
      groupLangTitle: "Acest grup compară scorurile tablelor zilei cu dicționarul: {lang}",
      groupCreateLang: "Grupul va compara tablele cu dicționarul: {lang} (cel ales acum). Limba grupului nu se mai poate schimba.",
      lang_pl: "polonez",
      lang_en: "englez",
      lang_uk: "ucrainean",
      lang_ro: "român",
      groupInviteCopied: "Linkul grupului a fost copiat – trimite-l prietenilor.",
      groupInvited: "Invitație în grupul „{name}” (dicționar: {lang}) – joacă tabla zilei, iar scorul tău va intra în tabelul grupului.",
      groupJoined: "Gata – ești în grupul „{name}”.",
      groupNotFound: "Grupul nu a fost găsit – poate a fost șters. Poți juca oricum tabla zilei.",
      groupFull: "Grupul e deja plin (50 de persoane).",
      groupError: "Nu s-a putut contacta serverul grupurilor. Încearcă puțin mai târziu.",
      groupBadName: "Alege alt nume pentru grup.",
      groupBadNick: "Porecla aceasta nu e permisă – în tabele va apărea „Anonim”.",
      groupLimit: "Ai deja 10 grupuri – asta e limita.",
      challengeIntro: "Scorul prietenului – {nick}: {score}. Poți să-l bați?",
      challengeVs: "Tu: {me} · {nick}: {score}",
      challengeHint: "Trimite scorul cu o grilă fără spoilere – prietenul joacă aceeași tablă și îți vede punctele.",
      groupIntroFriend: "{nick} și ceilalți prieteni își pot compara zilnic scorurile cu tine: creează un grup și trimite-le linkul – oricine joacă intră în tabelul comun: azi, săptămâna asta și seria.",
      challengeYou: "(tu)",
      totalDays: "Zile jucate: {days}",
      streakFresh: "O serie nouă – recordul tău: {days}.",
      copied: "Copiat – trimite prietenilor scorul cu linkul.",
      copyFailed: "Copiază acest text și trimite-l prietenilor:",
      appTitle: "Mai vrei o rundă?",
      appBody: "În aplicația Wordami joci cât vrei: Clasic, Blitz, Mega și joc personalizat, meciuri cu prietenii, niveluri și recorduri.",
      playButton: "Descarcă din Google Play",
      androidOnly: "Deocamdată Wordami e disponibil doar pentru Android.",
      inAppBrowser: "Nu se întâmplă nimic? Deschide linkul în browser (meniul ⋮ → Deschide în browser).",
      nextBoardLabel: "Tablă nouă în",
      days_one: "{count} zi",
      days_few: "{count} zile",
      days_other: "{count} de zile",
      streak: "Serie: {days}",
      streakNow: "{days} la rând",
      streakNone: "Joacă azi ca să începi o serie",
      bestStreak: "Cea mai lungă serie: {days}",
      historyPrev: "Table anterioare",
      historyMore: "Joacă mai multe zile și aici vor apărea mai multe table.",
      achShowAll: "Arată toate (încă {n})",
      achShowLess: "Restrânge",
      historyEmpty: "Aici vor apărea rezultatele tale din zilele următoare.",
      historyItem: "{date}",
      historyShowUnplayed: "Arată și cele nejucate",
      historyOnlyUnplayed: "Încă nu ai table jucate – bifează „Arată și cele nejucate”.",
      notPlayed: "nejucată",
      historyFound: "Cuvintele tale:",
      historyNoWords: "Detaliile cuvintelor se păstrează 40 de zile.",
      historySample: "(exemplu)",
      streakApp: "{days} la rând! Aplicația păstrează recordurile săptămânale, lunare și anuale.",
      otherLang: "Joacă tabla de azi și în altă limbă:",
      privacyLink: "Politica de confidențialitate",
      deleteLink: "Ștergerea contului",
      contactLink: "Contact",
      dictionaries: "Dicționare",
      dictUk: "ucrainean",
      dictRo: "român"
    }
  };

  const C = window.WordamiDailyCore;
  const CFG = window.WORDAMI_DAILY;
  const $ = id => document.getElementById(id);
  const t = (key, vars) => window.WordamiI18n.t(key, vars);
  const SVG = "http://www.w3.org/2000/svg";

  function pluralForm(count) {
    const lang = window.WordamiI18n.lang;
    if (lang === "pl") {
      if (count === 1) return "one";
      const m10 = count % 10, m100 = count % 100;
      return (m10 >= 2 && m10 <= 4 && !(m100 >= 12 && m100 <= 14)) ? "few" : "many";
    }
    if ((lang === "uk" || lang === "ro") && window.Intl && Intl.PluralRules) {
      const f = new Intl.PluralRules(lang).select(count);   // uk: one/few/many, ro: one/few/other
      return f;
    }
    return count === 1 ? "one" : "other";
  }
  function tp(base, count, vars) {
    const table = TEXT[window.WordamiI18n.lang] || TEXT.en;
    const form = pluralForm(count);
    const key = table[base + "_" + form] ? base + "_" + form : (table[base + "_other"] ? base + "_other" : base + "_many");
    return t(key, Object.assign({ count: count.toLocaleString(locale()) }, vars || {}));
  }
  function locale() { return { pl: "pl-PL", uk: "uk-UA", ro: "ro-RO" }[window.WordamiI18n.lang] || "en-GB"; }
  function fmtTime(ms) {
    const s = Math.max(0, Math.ceil(ms / 1000));
    return Math.floor(s / 60) + ":" + String(s % 60).padStart(2, "0");
  }
  const upper = w => w.toLocaleUpperCase(code === "uk" ? "uk" : code === "ro" ? "ro" : code === "pl" ? "pl" : "en");
  const el = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text !== undefined) e.textContent = text; return e; };

  // ---------------- stan zapisany (localStorage) ----------------
  let store = loadStore();
  function loadStore() {
    try {
      const s = JSON.parse(localStorage.getItem(STORE_KEY));
      if (s && typeof s === "object" && s.plays && Array.isArray(s.done)) return s;
    } catch (e) { /* prywatne okno albo uszkodzony zapis */ }
    return { plays: {}, done: [] };
  }
  function saveStore() {
    try { localStorage.setItem(STORE_KEY, JSON.stringify(store)); } catch (e) { /* bez zapisu – gra działa dalej */ }
  }
  function pruneStore() {
    for (const key of Object.keys(store.plays)) {
      const n = Number(key.split(":")[1]);
      if (!(n >= today - 40)) delete store.plays[key];
    }
    store.done = store.done.filter(n => n >= today - 400);
  }
  function record() {
    const key = code + ":" + today;
    return store.plays[key] || (store.plays[key] = { games: [] });
  }
  // Historia plansz (numer, data, układy, wynik) – tylko zapis w tle, strona jej nie pokazuje.
  function rememberBoard(score) {
    try {
      const h = JSON.parse(localStorage.getItem(HISTORY_KEY) || "{}");
      const key = code + ":" + today;
      const entry = h[key] || { n: today, date: day.date, lang: code, boards: day.games.map(g => ({ size: g.w, board: g.board })) };
      if (score !== undefined) {
        const found = record().games.flatMap(st => (st && st.found) || []);
        const all = games.reduce((s, g) => s + g.words.size, 0);
        entry.score = score;
        entry.words = found.length;
        entry.longest = found.reduce((a, w) => Array.from(w).length > Array.from(a).length ? w : a, "");
        entry.pct = all ? Math.round(found.length / all * 1000) / 10 : 0;
      }
      h[key] = entry;
      const keys = Object.keys(h);
      if (keys.length > 800) keys.sort((a, b) => h[a].n - h[b].n).slice(0, keys.length - 800).forEach(k => delete h[k]);
      localStorage.setItem(HISTORY_KEY, JSON.stringify(h));
    } catch (e) { /* bez historii */ }
  }

  // ---------------- dane dnia ----------------
  let today = 1, code = "en", day = null, games = [];
  let friend = null; // { n, lang } z linku /d/<nr>/<język>
  let screen = "loading", resultIsFresh = false;

  function availableLangs() {
    return CFG && CFG.langs ? Object.keys(CFG.langs).filter(l => CFG.langs[l].last >= today)
      .sort((a, b) => ORDER.indexOf(a) - ORDER.indexOf(b)) : [];
  }

  function pickBoardLang() {
    const langs = availableLangs();
    if (friend && langs.includes(friend.lang)) return friend.lang;
    let saved = null;
    try { saved = localStorage.getItem(BOARD_LANG_KEY); } catch (e) { /* brak */ }
    if (langs.includes(saved)) return saved;
    if (langs.includes(window.WordamiI18n.lang)) return window.WordamiI18n.lang;
    return langs.includes("en") ? "en" : langs[0];
  }

  async function loadDay() {
    show("loading");
    $("loading-text").textContent = t("loading");
    const entry = CFG.langs[code];
    if (!entry || today > entry.last || today < entry.first) { $("loading-text").textContent = t("noBoard"); return; }
    try {
      const res = await fetch("/daily/" + code + "/" + today + ".json", { cache: "no-cache" });
      if (!res.ok) throw new Error("HTTP " + res.status);
      const data = await res.json();
      if (!C.validateDay(data) || data.n !== today || data.lang !== code) throw new Error("invalid day file");
      day = data;
      games = day.games.map((g, i) => {
        const letters = Array.from(g.board);
        return { w: g.w, h: g.h, time: g.time, letters, lower: letters.map(c => c.toLowerCase()), count: g.count, maxPoints: g.maxPoints,
          words: new Set(C.decodeWords(g.words, code, today, i)) };
      });
    } catch (e) {
      $("loading-text").textContent = t("loadError");
      return;
    }
    rememberBoard();
    if (debugSamples) loadDebugHistory();
    route();
  }

  // Która gra dnia jest następna / w toku; wszystkie zakończone → wynik.
  function route() {
    const rec = record();
    for (let g = 0; g < games.length; g++) {
      const st = rec.games[g];
      if (st && st.done) continue;
      if (st && st.start) {
        if (Date.now() < st.start + games[g].time * 1000) return startGame(g, true);
        finishGame(g, false);
        continue;
      }
      return showIntro(g);
    }
    showResult();
  }

  // ---------------- ekrany ----------------
  function show(name) {
    screen = name;
    for (const s of ["loading", "game", "result"]) $("s-" + s).hidden = s !== name;
    if (name !== "game") $("nextclock").hidden = false;
    applyDesign();
    if (name !== "loading") requestAnimationFrame(() => { alignPanels(); alignClock(); });
  }

  // Ekran gry ma dwa stany: „intro” (tytuł, kapsułki, zakryta plansza z „Graj” na środku, wybór słownika pod planszą)
  // i „play” (zegar, punkty, słowo, przytrzymanie „zakończ”). Plansza i panele boczne zostają na miejscu.
  let introGame = 0, gameState = "intro";
  function setGameState(state) {
    gameState = state;
    $("pre").hidden = state !== "intro";
    $("hudwrap").hidden = state !== "play";
    $("btn-start").hidden = state !== "intro";
    $("boardwrap").classList.toggle("veiled", state === "intro");   // plansza lekko rozmyta do kliknięcia „Graj”
    $("btn-finish").hidden = state !== "play";
    if (state === "play") $("intro-boardlang").hidden = true;
    $("nextclock").hidden = state === "play";   // w trakcie rundy zegar do nowej planszy rozprasza
    applyDesign();
  }
  function showIntro(g) {
    introGame = g;
    clearInterval(timerId);
    playing = false;
    show("game");
    setGameState("intro");
    $("found").replaceChildren();
    renderIntro();
    setRings(1, false);
  }
  function renderRules() {
    const rules = [t("rule1"), t("rule2", { min: day.minLen }), t("rule3"), t("rule4")];
    if (games.length > 1) rules.push(t("ruleMulti", { count: games.length }));
    // *tekst* w tłumaczeniu = wyróżnione słowa (span.hl), bez innerHTML
    $("rules").replaceChildren(...rules.map(r => {
      const li = el("li");
      r.split("*").forEach((part, i) => { if (part) li.append(i % 2 ? el("span", "hl", part) : document.createTextNode(part)); });
      return li;
    }));
    renderScoring();
  }
  // „– zobacz punktację –”: tabela punktów za długość słowa z pliku dnia (day.points), np. 3–4: 10 … 8+: 110
  let scoringOpen = false;
  function renderScoring() {
    const pts = day.points || [];
    const cols = [];
    let last = Math.max(day.minLen, pts.length - 1);
    while (last > day.minLen && pts[last - 1] === pts[last]) last--;   // od tej długości punkty się nie zmieniają → „8+”
    for (let len = day.minLen; len <= last; len++) cols.push({ label: len + (len === last && last < 25 ? "+" : ""), pts: C.pointsFor(len, pts) });
    const head = el("tr"), row = el("tr");
    head.append(el("th", "", t("scoringLetters")), ...cols.map(c => el("th", "", c.label)));
    row.append(el("th", "", t("scoringPoints")), ...cols.map(c => el("td", "", String(c.pts))));
    $("scoring").replaceChildren(head, row);
    $("btn-scoring").textContent = t(scoringOpen ? "scoringHide" : "scoringShow");
    $("btn-scoring").setAttribute("aria-expanded", String(scoringOpen));
    $("scoring-wrap").classList.toggle("open", scoringOpen);
  }
  function renderIntro() {
    const g = introGame, count = games.length;
    game = games[g];
    $("intro-title").textContent = count > 1 ? t("introTitleGame", { g: g + 1, count }) : t("introTitle");
    renderCaps($("intro-caps"), game);
    renderRules();
    const soFar = record().games.slice(0, g).reduce((s, st) => s + (st && st.score || 0), 0);
    $("sofar").hidden = g === 0;
    $("sofar").textContent = t("soFar", { score: soFar.toLocaleString(locale()) });
    $("btn-start").textContent = g === 0 ? t("startButton") : t("nextGameButton");
    $("btn-start").classList.toggle("long", g > 0);
    const fn = $("friend-note");
    fn.hidden = !friend || g > 0;
    const fs = friendScore();
    if (fs) {
      fn.hidden = g > 0;
      fn.textContent = t("challengeIntro", { nick: fs.nick, score: t("points", { score: fs.score.toLocaleString(locale()) }) });
    } else if (friend) fn.textContent = friend.n === today ? t("friendSame") : t("friendOther");
    if (invite && (invite.name || invite.error) && g === 0) {
      fn.hidden = false;
      fn.textContent = invite.error ? t(invite.error) : t("groupInvited", { name: invite.name, lang: langName(invite.lang) });
    }
    renderBoardLang($("intro-boardlang"), g === 0 && !record().games.some(st => st && st.start));
    current = g;
    tiles = renderTiles($("board"), game, "blank");
    clearPath();
    requestAnimationFrame(() => { fitRings(); alignPanels(); });
  }

  // Kapsułki jak podgląd lobby w grze: szachownica N×N + rozmiar, zegar (proste kształty SVG) + czas rundy.
  function renderCaps(container, game) {
    const size = el("span", "cap");
    size.title = t("sizeLabel", { size: game.w });
    const grid = el("span", "minigrid");
    grid.style.setProperty("--n", game.w);
    for (let i = 0; i < game.w * game.h; i++) grid.appendChild(el("i", ((i % game.w) + Math.floor(i / game.w)) % 2 ? "alt" : ""));
    size.append(grid, el("b", "", game.w + "×" + game.h));
    const time = el("span", "cap");
    time.title = t("timeLabel", { time: fmtTime(game.time * 1000) });
    time.append(clockIcon(), el("b", "", fmtTime(game.time * 1000)));
    container.replaceChildren(size, time);
  }
  function clockIcon() {
    const s = document.createElementNS(SVG, "svg");
    s.setAttribute("viewBox", "0 0 26 26");
    s.setAttribute("aria-hidden", "true");
    const add = (tag, attrs) => { const e = document.createElementNS(SVG, tag); for (const k in attrs) e.setAttribute(k, attrs[k]); s.appendChild(e); };
    add("rect", { x: 10.5, y: 1, width: 5, height: 3.5, rx: 1.2, fill: "#ffd27a", stroke: "#03142a", "stroke-width": 1.4 });
    add("circle", { cx: 13, cy: 15, r: 10, fill: "#f15e2d", stroke: "#03142a", "stroke-width": 1.8 });
    add("circle", { cx: 13, cy: 15, r: 7.2, fill: "#fff" });
    add("line", { x1: 13, y1: 15, x2: 13, y2: 10, stroke: "#03142a", "stroke-width": 1.8, "stroke-linecap": "round" });
    add("line", { x1: 13, y1: 15, x2: 16.5, y2: 16.5, stroke: "#03142a", "stroke-width": 1.8, "stroke-linecap": "round" });
    add("circle", { cx: 13, cy: 15, r: 1.3, fill: "#f15e2d" });
    return s;
  }

  function renderBoardLang(container, enabled) {
    const langs = availableLangs();
    container.replaceChildren();
    if (langs.length < 2 || !enabled) { container.hidden = true; return; }
    container.hidden = false;
    container.appendChild(el("span", "", t("boardLang")));
    for (const l of langs) {
      const b = el("button", "", BOARD_LANG_NAMES[l] || l.toUpperCase());
      b.type = "button";
      b.setAttribute("aria-pressed", String(l === code));
      b.addEventListener("click", () => switchBoardLang(l));
      container.appendChild(b);
    }
  }

  function switchBoardLang(l) {
    if (l === code) return;
    code = l;
    friend = friend && friend.lang === l ? friend : null;
    try { localStorage.setItem(BOARD_LANG_KEY, l); } catch (e) { /* brak */ }
    loadDay();
  }

  // mode: "blank" (zakryte), "shuffle" (losowanie), "real"
  function renderTiles(container, game, mode) {
    container.style.setProperty("--n", game.w);
    container.closest(".boardwrap").style.setProperty("--n", game.w);
    const list = [];
    for (let i = 0; i < game.letters.length; i++) {
      const d = el("div", "tile" + (mode === "blank" ? " blank" : ""), mode === "blank" ? "W" : game.letters[i]);
      list.push(d);
    }
    container.replaceChildren(...list);
    return list;
  }

  // ---------------- runda ----------------
  let current = -1, game = null, tiles = [], path = [], playing = false, endAt = 0, timerId = 0;
  let pointerId = null, downCell = -1, moved = false, tapMode = false, cursor = null, tapHintShown = false;

  function startGame(g, resume) {
    current = g;
    game = games[g];
    show("game");
    setGameState("play");
    renderRules();
    tiles = renderTiles($("board"), game, resume ? "real" : "blank");
    $("found").replaceChildren();
    const st = record().games[g] || { found: [], score: 0 };
    for (const w of st.found || []) addChip(w, false);
    $("score").textContent = String(st.score || 0);
    $("gameof").textContent = games.length > 1 ? t("gameOf", { g: g + 1, count: games.length }) : "";
    setCurrent("", "");
    $("timer").textContent = fmtTime(game.time * 1000);
    clearPath();
    requestAnimationFrame(fitRings);
    setRings(1, false);
    if (resume) { begin(st.start); return; }
    countdown(() => {
      const rec = record();
      rec.games[g] = { found: [], score: 0, start: Date.now(), done: false };
      saveStore();
      tiles.forEach((d, i) => { d.className = "tile"; d.textContent = game.letters[i]; });
      begin(rec.games[g].start);
    });
  }

  // Odliczanie 3-2-1-Start z losowaniem liter na kostkach (jak GridVisual.LetterShuffleLoop w grze) i dźwiękiem losowania.
  function countdown(done) {
    const cd = $("countdown");
    const steps = ["3", "2", "1", t("go")];
    let i = 0;
    cd.hidden = false;
    cd.textContent = steps[0];
    sound.play("shuffle");
    sound.play("tick");
    tiles.forEach(d => { d.className = "tile shuffle"; });
    const shuffle = setInterval(() => {
      for (const d of tiles) d.textContent = game.letters[Math.floor(Math.random() * game.letters.length)];
    }, SHUFFLE_MS);
    const id = setInterval(() => {
      i++;
      if (i >= steps.length) { clearInterval(id); clearInterval(shuffle); cd.hidden = true; done(); return; }
      cd.textContent = steps[i];
      if (i < steps.length - 1) sound.play("tick");
    }, 650);
  }

  function begin(start) {
    endAt = start + game.time * 1000;
    playing = true;
    clearInterval(timerId);
    timerId = setInterval(tick, 200);
    tick();
  }

  function tick() {
    const left = endAt - Date.now();
    const warn = left <= WARN_MS;
    $("timer").textContent = fmtTime(left);
    $("timer").classList.toggle("warn", warn);
    setRings(Math.max(0, left) / (game.time * 1000), warn);
    if (left <= 0) finishGame(current, true);
  }

  // Linie czasu: dopasowanie prostokątów SVG do rozmiaru kapsułki i planszy (px), potem tylko przesunięcie kreski.
  function fitRing(svgId, rectSel, radius, pad) {
    const svg = $(svgId);
    if (!svg) return;
    const r = svg.getBoundingClientRect();
    if (!r.width) return;
    svg.setAttribute("viewBox", "0 0 " + r.width.toFixed(1) + " " + r.height.toFixed(1));
    for (const rect of svg.querySelectorAll(rectSel)) {
      rect.setAttribute("x", pad); rect.setAttribute("y", pad);
      rect.setAttribute("width", Math.max(0, r.width - 2 * pad).toFixed(1));
      rect.setAttribute("height", Math.max(0, r.height - 2 * pad).toFixed(1));
      rect.setAttribute("rx", Math.min(radius, (r.height - 2 * pad) / 2).toFixed(1));
    }
  }
  function fitRings() {
    fitRing("board-svg", "rect", 30, 2);   // pasek czasu na zewnątrz planszy (SVG wystaje 10 px poza ramkę)
  }
  function setRings(frac, warn) {
    const r = $("board-ring");
    r.style.strokeDashoffset = String(100 - 100 * frac);
    r.classList.toggle("warn", warn);
  }

  // Ekran wyniku (komputer): dolne panele kolumn – osiągnięcia (środek) i poprzednie plansze (prawa) – kończą się
  // na dole „Twoich statystyk” (lewa). Osiągnięcia: tyle, ile się zmieści, reszta pod „Pokaż wszystkie”.
  // Telefon: osiągnięcia – pierwsze 6, reszta zwinięta; poprzednie plansze – lista z przewijaniem.
  let achExpanded = false;
  const ACH_MOBILE = 6;
  function alignResult() {
    if (screen !== "result") return;
    const wide = window.matchMedia("(min-width: 900px)").matches;
    const ach = $("ach-panel"), hist = $("history-panel"), items = Array.from($("ach-grid").children), more = $("btn-ach-more");
    ach.style.height = ""; hist.style.height = "";
    items.forEach(li => li.classList.remove("achhide"));
    more.hidden = true;
    let hidden = 0;
    if (wide) {
      const target = $("mystats-panel").getBoundingClientRect().bottom;
      const hTop = hist.getBoundingClientRect().top;
      hist.style.height = Math.max(220, target - hTop) + "px";
      if (!achExpanded) {
        const aTop = ach.getBoundingClientRect().top;
        const h = Math.max(160, target - aTop);
        ach.style.height = h + "px";
        more.hidden = false;                       // miejsce na przycisk liczone przed ukryciem
        more.textContent = t("achShowAll", { n: 0 });
        const limit = ach.getBoundingClientRect().bottom - 14 - more.offsetHeight - 6;
        items.forEach(li => { if (li.getBoundingClientRect().bottom > limit) { li.classList.add("achhide"); hidden++; } });
      }
    } else if (!achExpanded) items.slice(ACH_MOBILE).forEach(li => { li.classList.add("achhide"); hidden++; });
    more.hidden = !(hidden || achExpanded);
    more.textContent = achExpanded ? t("achShowLess") : t("achShowAll", { n: hidden });
    if (achExpanded) ach.style.height = "";
    // „Zagraj więcej…” – gdy lista poprzednich plansz nie wypełnia panelu (albo jest bardzo krótka na telefonie)
    const list = $("hist-list"), note = $("hist-more");
    note.hidden = true;
    const rows = list.querySelectorAll("li button").length;
    if (wide) { note.hidden = false; if (list.scrollHeight > list.clientHeight + 2 || hist.scrollHeight > hist.clientHeight + 2) note.hidden = true; }
    else note.hidden = rows >= 5;
  }

  // Panele po bokach planszy (znalezione słowa, „Jak grać”) – na komputerze na wysokości planszy i tej samej wysokości.
  function alignPanels() {
    const panels = [$("found-panel"), $("howto-panel")];
    const wide = window.matchMedia("(min-width: 900px)").matches;
    for (const p of panels) { p.style.marginTop = ""; p.style.height = ""; }
    if (!wide || screen !== "game") return;
    const b = $("boardwrap").getBoundingClientRect();
    for (const p of panels) {
      const top = p.parentElement.getBoundingClientRect().top;
      p.style.marginTop = Math.max(0, b.top - top) + "px";
      p.style.height = b.height + "px";
    }
  }

  function finishGame(g, live) {
    const rec = record();
    const st = rec.games[g] || (rec.games[g] = { found: [], score: 0, start: Date.now() - games[g].time * 1000 });
    st.done = true;
    st.score = (st.found || []).reduce((s, w) => s + C.pointsFor(Array.from(w).length, day.points), 0);
    const allDone = rec.games.filter(x => x && x.done).length >= games.length;
    if (allDone && !store.done.includes(today)) store.done.push(today);
    saveStore();
    if (allDone) rememberBoard(rec.games.reduce((s, x) => s + (x && x.score || 0), 0));
    if (!live) return;
    playing = false;
    clearInterval(timerId);
    endPointer();
    clearPath();
    tapMode = false;
    sound.play("end");
    resultIsFresh = true;
    if (g + 1 < games.length) showIntro(g + 1); else showResult();
  }

  // --- wskazywanie kostek: przeciąganie (Pointer Events: dotyk i mysz) albo klikanie kolejnych liter ---
  function cellAt(e, radius) {
    const rect = $("board").getBoundingClientRect();
    const pitch = rect.width / game.w;
    const col = Math.floor((e.clientX - rect.left) / pitch), row = Math.floor((e.clientY - rect.top) / pitch);
    if (col < 0 || row < 0 || col >= game.w || row >= game.h) return -1;
    const cell = row * game.w + col;
    // tylko środek kostki (promień w rozstawach pól) – ruch po skosie nie zahacza o sąsiednie pola
    const r = tiles[cell].getBoundingClientRect();
    const d = Math.hypot(e.clientX - (r.left + r.width / 2), e.clientY - (r.top + r.height / 2)) / pitch;
    return d > radius ? -1 : cell;
  }

  function onDown(e) {
    if (!playing || pointerId !== null) return;
    e.preventDefault();
    const cell = cellAt(e, 0.72);
    if (cell < 0) return;
    pointerId = e.pointerId;
    try { $("boardwrap").setPointerCapture(e.pointerId); } catch (err) { /* stare przeglądarki */ }
    sound.unlock();
    downCell = cell;
    moved = false;
    if (!tapMode) { clearPath(); extend(cell); }
    setCursor(e);
  }
  function onMove(e) {
    if (e.pointerId !== pointerId || !playing) return;
    e.preventDefault();
    const cell = cellAt(e, 0.42);
    if (cell >= 0 && cell !== downCell && !moved) {
      moved = true;
      // przeciąganie kończy klikanie: od ostatniej klikniętej litery – kontynuacja słowa, od innej – nowe słowo
      if (tapMode) { tapMode = false; if (downCell !== path[path.length - 1]) { clearPath(); extend(downCell); } }
    }
    if (moved) extend(cell);
    setCursor(e);
  }
  function onUp(e) {
    if (e.pointerId !== pointerId) return;
    endPointer();
    if (moved || !playing) { tapMode = false; submit(); return; }
    // kliknięcie bez przeciągania
    if (!tapMode) { tapMode = true; showTapHint(); drawPath(); return; }
    const last = path[path.length - 1];
    if (downCell === last) { tapMode = false; submit(); }
    else if (path.length > 1 && downCell === path[path.length - 2]) extend(downCell);          // cofnięcie
    else if (!path.includes(downCell) && C.isAdjacent(last, downCell, game.w)) extend(downCell);
    else { clearPath(); extend(downCell); }                                                     // nowe słowo
  }
  function endPointer() {
    pointerId = null;
    cursor = null;
    drawCursor();
  }
  function setCursor(e) {
    const wrap = $("boardwrap").getBoundingClientRect();
    cursor = [e.clientX - wrap.left, e.clientY - wrap.top];
    drawCursor();
  }

  function extend(cell) {
    if (cell < 0) return;
    const last = path[path.length - 1];
    if (cell === last) return;
    if (path.length > 1 && cell === path[path.length - 2]) {
      tiles[last].classList.remove("on");
      path.pop();
    } else if (path.length === 0 || (!path.includes(cell) && C.isAdjacent(last, cell, game.w))) {
      path.push(cell);
      tiles[cell].classList.add("on");
      sound.play("tap", path.length);
      if (vibrateOn()) { try { navigator.vibrate(8); } catch (err) { /* brak */ } }
    } else return;
    drawPath();
  }

  function centers() {
    const wrap = $("boardwrap").getBoundingClientRect();
    return path.map(i => {
      const r = tiles[i].getBoundingClientRect();
      return [r.left - wrap.left + r.width / 2, r.top - wrap.top + r.height / 2];
    });
  }
  // Ślad słowa: łagodnie zaokrąglona linia (narożniki jako krzywe Béziera przez środki odcinków – jak BezierLineDrawer w grze).
  function drawPath() {
    setCurrent(path.map(i => game.letters[i]).join(""), "");
    const wrap = $("boardwrap").getBoundingClientRect();
    const svg = $("trail");
    svg.setAttribute("viewBox", "0 0 " + wrap.width.toFixed(1) + " " + wrap.height.toFixed(1));
    const pts = centers();
    const f = v => v.toFixed(1);
    // Zakręty zaokrąglone blisko środka kostki: łuk zaczyna się 30% odcinka przed literą i kończy 30% za nią
    // (wcześniej od połowy odcinka – ślad ścinał róg zamiast przechodzić przez literę).
    const K = 0.3;
    let d = "";
    if (pts.length === 1) d = "M" + f(pts[0][0]) + " " + f(pts[0][1]) + "l0.01 0";
    else if (pts.length > 1) {
      d = "M" + f(pts[0][0]) + " " + f(pts[0][1]);
      for (let i = 1; i < pts.length - 1; i++) {
        const c = pts[i], a = [c[0] + (pts[i - 1][0] - c[0]) * K, c[1] + (pts[i - 1][1] - c[1]) * K],
          b = [c[0] + (pts[i + 1][0] - c[0]) * K, c[1] + (pts[i + 1][1] - c[1]) * K];
        d += "L" + f(a[0]) + " " + f(a[1]) + "Q" + f(c[0]) + " " + f(c[1]) + " " + f(b[0]) + " " + f(b[1]);
      }
      const p = pts[pts.length - 1];
      d += "L" + f(p[0]) + " " + f(p[1]);
    }
    const line = $("trail-line");
    const w = wrap.width / game.w;
    line.setAttribute("stroke-width", (w * 0.14).toFixed(1));
    line.setAttribute("d", d);
    const glow = $("trail-glow");
    glow.setAttribute("stroke-width", (w * 0.3).toFixed(1));
    glow.setAttribute("d", d);
    startSparks();
    drawCursor();
  }
  // Fioletowy odcinek od ostatniej litery do aktualnej pozycji wskaźnika (jak InputIndicatorDrawer w grze).
  function drawCursor() {
    const c = $("trail-cursor");
    if (!cursor || !path.length || !game) { c.setAttribute("stroke-width", "0"); return; }
    const wrap = $("boardwrap").getBoundingClientRect();
    const r = tiles[path[path.length - 1]].getBoundingClientRect();
    c.setAttribute("x1", (r.left - wrap.left + r.width / 2).toFixed(1));
    c.setAttribute("y1", (r.top - wrap.top + r.height / 2).toFixed(1));
    c.setAttribute("x2", cursor[0].toFixed(1));
    c.setAttribute("y2", cursor[1].toFixed(1));
    c.setAttribute("stroke-width", (wrap.width / game.w * 0.09).toFixed(1));
  }

  function clearPath() {
    for (const i of path) if (tiles[i]) tiles[i].classList.remove("on");
    path = [];
    $("trail-line").setAttribute("d", "");
    $("trail-glow").setAttribute("d", "");
    stopSparks();
    drawCursor();
  }
  // Iskry: co ~70 ms 1–2 kropki w losowym miejscu śladu unoszą się i gasną (jak cząsteczki w grze). Limit 40 naraz.
  let sparkTimer = 0;
  const reduceMotion = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  function startSparks() {
    if (sparkTimer || reduceMotion) return;
    sparkTimer = setInterval(spawnSparks, 70);
  }
  function stopSparks() { clearInterval(sparkTimer); sparkTimer = 0; }
  function spawnSparks() {
    const line = $("trail-line"), g = $("trail-sparks");
    if (!path.length || !game) return stopSparks();
    let len = 0;
    try { len = line.getTotalLength(); } catch (e) { return; }
    const w = $("boardwrap").getBoundingClientRect().width / game.w;
    for (let k = 0; k < 2 && g.childElementCount < 40; k++) {
      const pt = len > 0 ? line.getPointAtLength(Math.random() * len) : centers()[0] && { x: centers()[0][0], y: centers()[0][1] };
      if (!pt) return;
      const c = document.createElementNS(SVG, "circle");
      c.setAttribute("cx", pt.x.toFixed(1)); c.setAttribute("cy", pt.y.toFixed(1));
      c.setAttribute("r", (w * (0.025 + Math.random() * 0.03)).toFixed(1));
      c.setAttribute("class", "spark s" + (1 + Math.floor(Math.random() * 3)));
      c.style.setProperty("--dx", ((Math.random() - 0.5) * w * 0.5).toFixed(1) + "px");
      c.style.setProperty("--dy", (-(0.25 + Math.random() * 0.45) * w).toFixed(1) + "px");
      c.addEventListener("animationend", () => c.remove());
      g.appendChild(c);
    }
  }

  let flashTimer = 0, plusTimer = 0;
  function setCurrent(text, cls) {
    clearTimeout(flashTimer);
    const c = $("current");
    c.className = "current" + (cls ? " " + cls : "");
    c.textContent = text;
  }
  // Wynik słowa: zielone / czerwone / „już było” przez FLASH_MS, potem znika (nowe słowo zastępuje je od razu).
  function flashCurrent(text, cls) {
    setCurrent(text, cls);
    flashTimer = setTimeout(() => {
      $("current").classList.add("fade");
      flashTimer = setTimeout(() => setCurrent("", ""), 350);
    }, FLASH_MS);
  }
  function showPlus(pts) {
    const p = $("plus");
    clearTimeout(plusTimer);
    p.textContent = "+" + pts;
    p.classList.remove("show"); void p.offsetWidth; p.classList.add("show");
    plusTimer = setTimeout(() => p.classList.remove("show"), FLASH_MS);
  }

  function submit() {
    const cells = path.slice();
    const word = cells.map(i => game.lower[i]).join("");
    const shown = cells.map(i => game.letters[i]).join("");
    clearPath();
    if (cells.length < day.minLen) { setCurrent("", ""); return; }
    const st = record().games[current];
    if (st.found.includes(word)) {
      flashCurrent(shown + " – " + t("already"), "dup");
      flashChip(word);
      return;
    }
    if (!game.words.has(word)) {
      flashCurrent(shown, "bad");
      sound.play("wrong");
      return;
    }
    const pts = C.pointsFor(cells.length, day.points);
    st.found.push(word);
    st.score = (st.score || 0) + pts;
    saveStore();
    const sc = $("score");
    sc.textContent = String(st.score);
    sc.classList.remove("bump"); void sc.offsetWidth; sc.classList.add("bump");
    flashCurrent(shown, "ok");
    showPlus(pts);
    for (const i of cells) { tiles[i].classList.remove("hit"); void tiles[i].offsetWidth; tiles[i].classList.add("hit"); }
    addChip(word, true);
    sound.play("word");
  }

  function chipClass(len) { return len >= 8 ? "l8" : len >= 5 ? "l" + len : ""; }
  function addChip(word, front) {
    const li = el("li", chipClass(Array.from(word).length), upper(word));
    li.dataset.word = word;
    const list = $("found");
    if (front) list.prepend(li); else list.append(li);
  }
  function flashChip(word) {
    for (const li of $("found").children)
      if (li.dataset.word === word) { li.classList.remove("flash"); void li.offsetWidth; li.classList.add("flash"); }
  }

  // --- podpowiedź przy klikaniu liter („polecane jest przeciąganie”), z × i „nie pokazuj ponownie” ---
  function showTapHint() {
    if (tapHintShown) return;
    tapHintShown = true;
    let never = false;
    try { never = localStorage.getItem(TAP_HINT_KEY) === "1"; } catch (e) { /* brak */ }
    if (!never) $("tap-hint").hidden = false;
  }
  function closeTapHint() {
    $("tap-hint").hidden = true;
    if ($("tap-hint-never").checked) { try { localStorage.setItem(TAP_HINT_KEY, "1"); } catch (e) { /* brak */ } }
  }

  // --- przytrzymanie, aby zakończyć ---
  let holdTimer = 0;
  function holdStart(e) {
    if (!playing) return;
    e.preventDefault();
    $("btn-finish").classList.add("active");
    holdTimer = setTimeout(() => { holdEnd(); finishGame(current, true); }, HOLD_MS);
  }
  function holdEnd() {
    clearTimeout(holdTimer);
    $("btn-finish").classList.remove("active");
  }

  // ---------------- wynik ----------------
  function showResult() {
    show("result");
    renderResult(true);
  }

  function renderResult(animate) {
    const rec = record();
    const total = rec.games.reduce((s, st) => s + (st && st.score || 0), 0);
    const found = rec.games.flatMap(st => (st && st.found) || []);
    const longest = found.slice().sort((a, b) => Array.from(b).length - Array.from(a).length || a.localeCompare(b))[0];
    $("res-title").textContent = t("resultTitle");
    countUp($("res-score"), total, animate && resultIsFresh);
    $("res-stats").textContent = tp("words", found.length) + (longest ? " · " + t("longest", { word: upper(longest) }) : "");

    const bd = $("res-breakdown");
    bd.hidden = games.length < 2;
    bd.replaceChildren(...games.map((g, i) => el("li", "",
      t("breakdown", { g: i + 1, size: g.w, score: ((rec.games[i] && rec.games[i].score) || 0).toLocaleString(locale()) }))));

    const totalWords = games.reduce((s, g) => s + g.words.size, 0);
    const maxPts = games.reduce((s, g) => s + (g.maxPoints || 0), 0);
    const nf = v => v.toLocaleString(locale());
    // „Garść statystyk o planszy” – tylko o dzisiejszej planszy
    $("board-words").textContent = t("boardWords", { n: nf(totalWords) });
    const allWords = games.flatMap(g => Array.from(g.words));
    // „Twoje statystyki” → Dziś
    const betterPct = C.percentBelow(total, compareData().values);
    const longestToday = found.reduce((a, w) => Array.from(w).length > Array.from(a).length ? w : a, "");
    const todayRows = [["tScore", t("points", { score: nf(total) })], ["tWords", t("tWordsVal", { found: nf(found.length), total: nf(totalWords) })],
      ["tPctMax", maxPts ? nf(Math.round(total / maxPts * 1000) / 10) + "%" : "–"], ["tPctWords", totalWords ? nf(Math.round(found.length / totalWords * 1000) / 10) + "%" : "–"],
      ["tLongest", longestToday ? upper(longestToday) : "–"], ["tBetter", betterPct === null ? "–" : t("tBetterVal", { pct: betterPct })]];
    $("my-today").replaceChildren(...todayRows.map(([k, v]) => { const d = el("div", "stat"); d.dataset.k = k; d.append(el("dt", "", t(k)), el("dd", "", v)); return d; }));
    renderLengths($("res-lengths"), found, allWords);
    const foundSet = new Set(found);
    const missed = [];
    games.forEach(g => g.words.forEach(w => { if (!foundSet.has(w) && Array.from(w).length >= MISSED_MIN_LEN) missed.push(w); }));
    missed.sort((a, b) => Array.from(b).length - Array.from(a).length || a.localeCompare(b));
    $("res-missed-title").textContent = missed.length ? t("missedTitle") : t("missedNone");
    $("res-missed").replaceChildren(...missed.slice(0, MISSED_SHOWN).map(w => el("span", "chip " + chipClass(Array.from(w).length), upper(w))));

    renderCompare();

    setupAppButtons(resultIsFresh ? "daily_result" : "daily_played");
    const streak = C.streak(store.done, today);
    if (dayDone()) rememberBoard(total);   // uzupełnia wpis historii (najdłuższe słowo, odsetek) także dla gier sprzed tej wersji
    renderHistory(streak);
    renderChallenge();
    renderOverall();
    renderStatsRange();
    updateAchievements(animate && resultIsFresh);
    requestAnimationFrame(alignResult);
    if (!realDist || realDist.key !== code + ":" + today) syncStats();
    renderGroups();
    if (animate) groupsOnResult();
    const nick = $("nick");
    nick.placeholder = t("nickPlaceholder");
    if (document.activeElement !== nick) { try { nick.value = localStorage.getItem(NICK_KEY) || ""; } catch (e) { /* brak */ } }
    const milestone = resultIsFresh && STREAK_MILESTONES.includes(streak);
    $("streak-app").hidden = !milestone;
    if (milestone) { $("streak-app").textContent = t("streakApp", { days: tp("days", streak) }); setupAppButtons("daily_streak"); }

    const others = availableLangs().filter(l => l !== code && !(store.plays[l + ":" + today] && store.plays[l + ":" + today].games.length >= 1 &&
      store.plays[l + ":" + today].games.every(st => st && st.done)));
    const ol = $("otherlang");
    ol.hidden = others.length === 0;
    if (others.length) {
      ol.replaceChildren(el("p", "small", t("otherLang")), ...others.map(l => {
        const b = el("button", "btn mini");
        b.append(flagImg(l), document.createTextNode(BOARD_LANG_NAMES[l] || l.toUpperCase()));
        b.type = "button";
        b.addEventListener("click", () => { friend = null; resultIsFresh = false; switchBoardLang(l); });
        return b;
      }));
    }
  }

  // ---------------- statystyki: dziś / ogólne ----------------
  let statsRange = "today";
  function renderStatsRange() {
    // obie zakładki zostają w układzie (niewidoczna – .off), więc panel ma wysokość wyższej z nich
    for (const [id, on] of [["stats-today", statsRange === "today"], ["stats-all", statsRange === "all"]]) {
      $(id).classList.toggle("off", !on);
      $(id).setAttribute("aria-hidden", String(!on));
    }
    for (const b of $("stats-range").querySelectorAll("button")) b.classList.toggle("on", b.dataset.r === statsRange);
  }
  function renderLengths(tbl, found, all) {
    const rows = C.lengthBreakdown(found || [], all, day.minLen).filter(r => r.total > 0);
    const head = el("tr"), tot = el("tr");
    head.append(el("th", "", t("lenHead")), ...rows.map(r => el("th", "", r.len + (r.plus ? "+" : ""))));
    tot.append(el("th", "", found ? t("lenTotal") : t("lenCount")), ...rows.map(r => el("td", "", String(r.total))));
    if (!found) return tbl.replaceChildren(head, tot);
    const mine = el("tr");
    mine.append(el("th", "", t("lenFound")), ...rows.map(r => el("td", r.found ? "has" : "", String(r.found))));
    tbl.replaceChildren(head, mine, tot);
  }
  // Wskaźniki z zapisu przeglądarki: historia plansz (wynik, słowa, najdłuższe słowo, odsetek) + słowa z ostatnich 40 dni.
  function achFlags() { try { return JSON.parse(localStorage.getItem(ACH_FLAGS_KEY) || "{}") || {}; } catch (e) { return {}; } }
  function setAchFlag(name, value) {
    const f = achFlags();
    f[name] = value === undefined ? (f[name] || 0) + 1 : value;
    try { localStorage.setItem(ACH_FLAGS_KEY, JSON.stringify(f)); } catch (e) { /* brak */ }
    if (screen === "result") updateAchievements(true);
  }
  function overallMetrics() {
    let h = {};
    try { h = JSON.parse(localStorage.getItem(HISTORY_KEY) || "{}"); } catch (e) { /* brak */ }
    const played = Object.values(h).filter(e => e && e.score !== undefined && !e.sample);
    const longestOf = list => list.reduce((a, w) => Array.from(w || "").length > Array.from(a).length ? w : a, "");
    const recent = Object.values(store.plays).flatMap(p => (p.games || []).flatMap(st => (st && st.done && st.found) || []));
    const longest = longestOf(played.map(e => e.longest).concat(recent));
    const perDay = {};
    for (const e of played) (perDay[e.n] = perDay[e.n] || new Set()).add(e.lang);
    const f = achFlags();
    const sum = played.reduce((a, e) => a + e.score, 0);
    return {
      boards: played.length,
      days: new Set(store.done).size,
      bestStreak: bestStreak(),
      avg: played.length ? Math.round(sum / played.length) : 0,
      bestScore: played.reduce((a, e) => Math.max(a, e.score), 0),
      bestWords: played.reduce((a, e) => Math.max(a, e.words || 0), 0),
      totalWords: played.reduce((a, e) => a + (e.words || 0), 0),
      longestWord: longest, longest: Array.from(longest).length,
      bestPct: played.reduce((a, e) => Math.max(a, e.pct || 0), 0),
      langsOneDay: Object.values(perDay).reduce((a, set) => Math.max(a, set.size), 0),
      group: (f.group || myGroups().length) ? 1 : 0, shared: f.shared ? 1 : 0, duelWins: f.duelWins || 0
    };
  }
  function renderOverall() {
    const m = overallMetrics(), n = v => v.toLocaleString(locale());
    const rows = [["statDays", n(m.days)], ["statBestStreak", tp("days", m.bestStreak)], ["statAvg", t("points", { score: n(m.avg) })],
      ["statBest", t("points", { score: n(m.bestScore) })], ["statMostWords", n(m.bestWords)], ["statTotalWords", n(m.totalWords)],
      ["statLongest", m.longestWord ? upperFor(m.longestWord, code) : "–"], ["statBestPct", m.bestPct.toLocaleString(locale()) + "%"]];
    $("my-stats").replaceChildren(...rows.map(([k, v]) => { const d = el("div", "stat"); d.append(el("dt", "", t(k)), el("dd", "", v)); return d; }));
  }
  function updateAchievements(announce) {
    let unlocked = {};
    try { unlocked = JSON.parse(localStorage.getItem(ACH_KEY) || "{}") || {}; } catch (e) { /* brak */ }
    const r = C.evaluateAchievements(overallMetrics(), unlocked, new Date().toISOString().slice(0, 10));
    if (r.fresh.length) try { localStorage.setItem(ACH_KEY, JSON.stringify(r.unlocked)); } catch (e) { /* brak */ }
    const got = r.list.filter(a => a.done).length;
    $("ach-count").textContent = t("achCount", { n: got, total: r.list.length });
    $("ach-grid").replaceChildren(...r.list.map(a => {
      const li = el("li", "ach tier" + a.tier + (a.done ? "" : " locked") + (announce && r.fresh.includes(a.id) ? " new" : ""));
      const medal = el("span", "medal");
      medal.append(el("span", "icon", a.icon));
      const txt = el("div", "achtext");
      txt.append(el("b", "", t("ach_" + a.id)), el("span", "desc", t("ach_" + a.id + "_d")));
      if (!a.done && a.target > 1) {
        const bar = el("span", "bar"), fill = el("i");
        fill.style.width = Math.round(a.cur / a.target * 100) + "%";
        bar.append(fill);
        const u = a.id.startsWith("pct") ? "%" : "";
        txt.append(bar, el("span", "prog", a.cur.toLocaleString(locale()) + u + " / " + a.target.toLocaleString(locale()) + u));
      }
      li.title = a.done ? t("achGot", { date: new Date(a.at + "T12:00:00").toLocaleDateString(locale()) }) : t("ach_" + a.id + "_d");
      li.append(medal, txt);
      return li;
    }));
    const note = $("ach-new");
    if (announce && r.fresh.length) {
      note.textContent = "\u{1F3C5} " + t("achNew", { list: r.fresh.map(id => t("ach_" + id)).join(", ") });
      note.hidden = false;
    } else if (!announce) note.hidden = true;
  }

  // Seria i poprzednie plansze (historia z localStorage; dzisiejsza plansza pomijana). Klik → układ planszy, wynik, słowa.
  let openHistory;   // undefined = domyślnie rozwinięta najnowsza plansza; null = gracz zwinął
  function bestStreak() {
    const days = Array.from(new Set(store.done)).sort((a, b) => a - b);
    let best = 0, run = 0;
    days.forEach((d, i) => { run = i > 0 && days[i - 1] === d - 1 ? run + 1 : 1; best = Math.max(best, run); });
    return best;
  }
  function renderHistory(streak) {
    $("hist-streak").textContent = streak > 0 ? t("streakNow", { days: tp("days", streak) }) : t("streakNone");
    const best = bestStreak();
    $("hist-best").textContent = streak <= 1 && best > 1 ? t("streakFresh", { days: tp("days", best) })
      : best > 0 ? t("bestStreak", { days: tp("days", best) }) : "";
    const totalDays = new Set(store.done).size;
    $("hist-total").textContent = totalDays > 0 ? t("totalDays", { days: totalDays.toLocaleString(locale()) }) : "";
    let h = {};
    try { h = JSON.parse(localStorage.getItem(HISTORY_KEY) || "{}"); } catch (e) { /* brak */ }
    for (const e of debugHistory) if (!h[e.key]) h[e.key] = e;
    // dzisiejsza plansza bieżącego języka tylko, gdy już rozegrana; plansze z przyszłości – nigdy (poza przykładami debug)
    const all = Object.keys(h).map(k => Object.assign({ key: k }, h[k]))
      .filter(e => e.sample || e.n < today || (e.n === today && e.score !== undefined))
      .sort((a, b) => (b.date || "").localeCompare(a.date || "") || a.lang.localeCompare(b.lang));
    const playedCount = all.filter(e => e.score !== undefined).length;
    // „pokaż też nierozegrane”: wybór gracza, a bez wyboru – zaznaczone tylko, gdy zagranych jest mniej niż 2
    let stored = null;
    try { stored = localStorage.getItem(HIST_UNPLAYED_KEY); } catch (e) { /* brak */ }
    const showUnplayed = stored === null ? playedCount < 2 : stored === "1";
    $("hist-unplayed").checked = showUnplayed;
    const entries = all.filter(e => showUnplayed || e.score !== undefined).slice(0, 60);
    const list = $("hist-list");
    if (!entries.length) {
      list.replaceChildren(el("li", "histempty", all.length ? t("historyOnlyUnplayed") : t("historyEmpty")));
      $("hist-detail").hidden = true;
      return;
    }
    if (openHistory === undefined) openHistory = entries[0].key;
    const multiLang = availableLangs().length > 1 || entries.some(e => e.lang !== code);
    list.replaceChildren(...entries.map(e => {
      const li = el("li");
      const b = el("button");
      b.type = "button";
      b.setAttribute("aria-expanded", String(openHistory === e.key));
      const date = new Date(e.date + "T12:00:00").toLocaleDateString(locale(), { day: "numeric", month: "numeric", year: "numeric" });
      const label = el("span", "", t("historyItem", { date }) + (multiLang ? " · " + e.lang.toUpperCase() : "") +
        (e.sample ? " " + t("historySample") : ""));
      const pts = e.score !== undefined ? el("span", "pts", t("points", { score: e.score.toLocaleString(locale()) })) : el("span", "none", t("notPlayed"));
      b.append(label, pts);
      b.addEventListener("click", () => { openHistory = openHistory === e.key ? null : e.key; renderHistory(streak); alignResult(); });
      li.appendChild(b);
      return li;
    }));
    const open = entries.find(e => e.key === openHistory);
    const det = $("hist-detail");
    det.hidden = !open;
    if (!open) return;
    det.replaceChildren();
    for (const g of open.boards || []) {
      const mb = el("div", "minib");
      mb.style.setProperty("--n", g.size);
      for (const ch of Array.from(g.board)) mb.appendChild(el("span", "", ch));
      det.appendChild(mb);
    }
    if (open.score !== undefined) det.appendChild(el("p", "", t("points", { score: open.score.toLocaleString(locale()) }) + " · " + tp("words", open.words || 0)));
    const rec = store.plays[open.key] || (open.sample ? { games: [{ found: open.found }] } : null);
    const words = rec ? rec.games.flatMap(st => (st && st.found) || []) : null;
    if (words && words.length) {
      det.appendChild(el("p", "stats", t("historyFound")));
      const box = el("div", "missed");
      words.slice().sort((a, b) => Array.from(b).length - Array.from(a).length).forEach(w => box.appendChild(el("span", "chip " + chipClass(Array.from(w).length), upperFor(w, open.lang))));
      det.appendChild(box);
    } else if (open.score !== undefined) det.appendChild(el("p", "stats small", t("historyNoWords")));
  }
  // TYMCZASOWE (?debug): przykładowe poprzednie plansze – prawdziwe układy z plików dni 2–7, wymyślone wyniki i słowa
  // (ok. 15% słów planszy). Tylko w pamięci, nic nie trafia do localStorage. Usunąć razem z przełącznikiem debug.
  let debugHistory = [], debugSamples = false;
  async function loadDebugHistory() {
    const out = [];
    for (let k = 2; k <= 7; k++) {
      try {
        const res = await fetch("/daily/" + code + "/" + k + ".json");
        if (!res.ok) continue;
        const d = await res.json();
        const words = C.decodeWords(d.games[0].words, code, k, 0);
        const found = words.filter((w, i) => (i + k) % (4 + k % 4) === 0).slice(0, 12 + 3 * k);
        const score = found.reduce((s, w) => s + C.pointsFor(Array.from(w).length, d.points), 0);
        const played = k !== 4; // jedna „nierozegrana” dla podglądu
        out.push({ key: code + ":sample" + k, n: k, date: d.date,
          lang: code, boards: d.games.map(g => ({ size: g.w, board: g.board })), sample: true,
          score: played ? score : undefined, words: played ? found.length : undefined, found: played ? found : [] });
      } catch (e) { /* pomijamy */ }
    }
    debugHistory = out;
    if (screen === "result") renderHistory(C.streak(store.done, today));
  }
  const upperFor = (w, lang) => w.toLocaleUpperCase(["pl", "uk", "ro"].includes(lang) ? lang : "en");

  // Licznik punktów: naliczanie od zera tuż po rundzie (jak w grze), przy powrocie od razu wartość końcowa.
  let countTimer = 0;
  function countUp(target, total, animate) {
    cancelAnimationFrame(countTimer);
    const fmt = v => t("points", { score: v.toLocaleString(locale()) });
    if (!animate || total <= 0) { target.textContent = fmt(total); return; }
    const t0 = performance.now(), dur = Math.min(1400, 500 + total);
    const step = now => {
      const k = Math.min(1, (now - t0) / dur), eased = 1 - Math.pow(1 - k, 3);
      target.textContent = fmt(Math.round(total * eased / 10) * 10);
      if (k < 1) countTimer = requestAnimationFrame(step);
    };
    countTimer = requestAnimationFrame(step);
  }

  // „Lepiej niż X%” + wykres: boty → mieszanka → same prawdziwe wyniki (od REAL_MIN); dopisek pod wykresem wg trybu.
  function renderCompare() {
    const total = record().games.reduce((s, st) => s + (st && st.score || 0), 0);
    const data = compareData();
    const pct = C.percentBelow(total, data.values);
    $("res-pct").textContent = pct === null ? "" : t("betterThan", { pct });
    drawHistogram(total);
    $("res-note").textContent = data.mode === "real" ? t("realNote", { n: data.real.toLocaleString(locale()) }) : t("botsNote");
    const tile = document.querySelector('#my-today [data-k="tBetter"] dd');
    if (tile) tile.textContent = pct === null ? "–" : t("tBetterVal", { pct });
  }
  function drawHistogram(player) {
    const svg = $("res-hist");
    svg.replaceChildren();
    svg.setAttribute("aria-label", t("histLabel"));
    const h = C.histogram(compareData().values, player, 24);
    const W = 360, H = 96, y0 = 16, bottom = 4, gap = 2;
    const bw = W / h.counts.length;
    const peak = Math.max(...h.counts, 1);
    const rect = (x, y, w, hh, cls) => {
      const r = document.createElementNS(SVG, "rect");
      r.setAttribute("x", String(x)); r.setAttribute("y", String(y));
      r.setAttribute("width", String(w)); r.setAttribute("height", String(hh)); r.setAttribute("rx", "2");
      if (cls) r.setAttribute("class", cls);
      svg.appendChild(r);
    };
    h.counts.forEach((c, i) => {
      const bh = Math.max(c ? 2 : 0, (H - y0 - bottom) * c / peak);
      rect(i * bw + gap / 2, H - bottom - bh, Math.max(1, bw - gap), bh, i === h.playerBucket ? "me" : "");
    });
    const x = h.playerBucket * bw + bw / 2;
    rect(x - 1, y0 - 2, 2, H - y0 - bottom + 2, "me");
    const label = document.createElementNS(SVG, "text");
    label.setAttribute("x", String(Math.min(W - 4, Math.max(4, x))));
    label.setAttribute("y", "11");
    label.setAttribute("text-anchor", x < 20 ? "start" : x > W - 20 ? "end" : "middle");
    label.textContent = t("you");
    svg.appendChild(label);
  }

  // Zegar zawsze dokładnie nad środkiem środkowej kolumny (pomiar zamiast zgadywania – zoom, czcionki, szerokości elementów).
  function alignClock() {
    const clock = $("nextclock");
    clock.style.transform = "";
    if (!window.matchMedia("(min-width: 900px)").matches) return;
    const sc = document.querySelector("section.screen:not([hidden]) .col-main");
    if (!sc) return;
    const m = sc.getBoundingClientRect(), c = clock.getBoundingClientRect();
    const dx = (m.left + m.width / 2) - (c.left + c.width / 2);
    if (Math.abs(dx) > 0.5) clock.style.transform = "translateX(" + dx.toFixed(1) + "px)";
  }

  // ---------------- zegar do nowej planszy (u góry strony) ----------------
  let lastClock = "";
  function renderClock() {
    const now = new Date();
    // nowy dzień → nowa plansza (przed datą planszy nr 1 strona pokazuje planszę nr 1 – bez przeładowań)
    if (CFG && CFG.epoch && Math.max(1, C.dayNumber(CFG.epoch, now)) !== today && !playing) { location.reload(); return; }
    const s = Math.floor(C.msToNextDay(now) / 1000);
    const text = [Math.floor(s / 3600), Math.floor(s / 60) % 60, s % 60].map(v => String(v).padStart(2, "0")).join("");
    const box = $("nc-digits");
    if (box.children.length !== 8) {
      box.replaceChildren();
      for (let i = 0; i < 6; i++) {
        if (i === 2 || i === 4) box.appendChild(el("span", "sep", ":"));
        const dg = el("span", "dg");
        dg.appendChild(el("span", "", text[i]));
        box.appendChild(dg);
      }
      lastClock = text;
      return;
    }
    if (text === lastClock) return;
    const cells = box.querySelectorAll(".dg");
    for (let i = 0; i < 6; i++) {
      if (text[i] === lastClock[i]) continue;
      const dg = cells[i];
      for (const old of Array.from(dg.children)) {
        if (old.classList.contains("out")) { old.remove(); continue; }
        old.classList.remove("in"); old.classList.add("out");
        setTimeout(() => old.remove(), 450);
      }
      dg.appendChild(el("span", "in", text[i]));
    }
    lastClock = text;
  }

  // ---------------- udostępnianie ----------------
  // ---------- wynik znajomego z linku (?w=KOD) ----------
  // Link z „Udostępnij wynik” niesie tylko wynik osoby udostępniającej (od 2026-12-22; tabela znajomych = grupa dnia).
  // Stare linki z łańcuchem do 8 osób: liczy się ostatni wpis – to osoba, która udostępniła.
  function myNick() {
    let n = "";
    try { n = localStorage.getItem(NICK_KEY) || ""; } catch (e) { /* brak */ }
    n = C.sanitizeNick(n);
    return n && !C.isOffensive(n) ? n : t("anon");
  }
  function mySid() {
    try {
      let v = localStorage.getItem(SID_KEY);
      if (!/^[a-f0-9]{8}$/.test(v || "")) {
        const a = new Uint8Array(4); crypto.getRandomValues(a);
        v = Array.from(a, b => b.toString(16).padStart(2, "0")).join("");
        localStorage.setItem(SID_KEY, v);
      }
      return v;
    } catch (e) { return null; }
  }
  function friendScore() {
    const key = code + ":" + today;
    let entries = null, sender = null;
    if (friend && friend.chain && friend.n === today && (friend.lang || code) === code) {
      entries = friend.chain; sender = friend.sender || null;
      try { localStorage.setItem(CHALLENGE_KEY, JSON.stringify({ key, entries, sender })); } catch (e) { /* brak */ }
    } else {
      try {
        const c = JSON.parse(localStorage.getItem(CHALLENGE_KEY) || "null");
        if (c && c.key === key && Array.isArray(c.entries)) { entries = c.entries; sender = c.sender || null; }
      } catch (e) { /* brak */ }
    }
    const last = entries && entries[entries.length - 1];
    if (!last) return null;
    // własny link (ta sama przeglądarka albo ten sam pseudonim) – to nie jest wynik znajomego
    if (sender && sender === mySid()) return null;
    if (!sender && myNick() !== t("anon") && C.sanitizeNick(last.nick).toLowerCase() === myNick().toLowerCase()) return null;
    return { nick: C.isOffensive(last.nick) ? t("anon") : last.nick, score: last.score | 0, words: last.words | 0 };
  }
  function dayTotals() {
    const rec = record();
    return { score: rec.games.reduce((s, st) => s + (st && st.score || 0), 0), words: rec.games.reduce((s, st) => s + ((st && st.found) || []).length, 0) };
  }
  function renderChallenge() {
    const fs = friendScore(), vs = $("challenge-vs");
    vs.hidden = !fs;
    if (fs) {
      const tot = dayTotals(), pts = n => t("points", { score: n.toLocaleString(locale()) });
      vs.textContent = t("challengeVs", { me: pts(tot.score), nick: fs.nick, score: pts(fs.score) });
      vs.className = "vsline " + (tot.score > fs.score ? "win" : tot.score < fs.score ? "lose" : "");
      const duelKey = code + ":" + today;
      if (tot.score > fs.score && dayDone() && achFlags().duelDay !== duelKey) {
        const f = achFlags();
        f.duelWins = (f.duelWins || 0) + 1; f.duelDay = duelKey;
        try { localStorage.setItem(ACH_FLAGS_KEY, JSON.stringify(f)); } catch (e) { /* brak */ }
      }
    }
    $("challenge-hint").textContent = t("challengeHint");
  }

  // Tekst udostępnienia: nagłówek z datą, wynik, siatka emoji bez spoilerów (ile słów przeszło przez pole),
  // link z moim wynikiem (?w=KOD – znajomy zobaczy go przed grą i porówna po rundzie).
  function shareText() {
    const rec = record();
    const tot = dayTotals();
    const date = new Date(day.date + "T12:00:00").toLocaleDateString(locale(), { day: "numeric", month: "numeric", year: "numeric" });
    const lines = [games.length > 1 ? t("shareHeadMulti", { count: games.length, date }) : t("shareHead", { date }),
      t("shareScore", { score: tot.score.toLocaleString(locale()), words: tp("words", tot.words) })];
    games.forEach((g, i) => lines.push(C.emojiGrid(C.heatCounts((rec.games[i] && rec.games[i].found) || [], g.lower, g.w, g.h), g.w)));
    const url = "https://wordami.app/d/" + today + "/" + code + "?w=" + C.encodeChallenge([{ nick: myNick(), score: tot.score, words: tot.words }]) +
      (mySid() ? "&s=" + mySid() : "");
    lines.push(t(games.length > 1 ? "shareCtaMulti" : "shareCta", { url }));
    return lines.join("\n");
  }

  // Telefon: systemowe „Udostępnij”. Komputer (bez Androida i iOS): od razu kopia do schowka + komunikat.
  function showShareStatus(text, id) {
    const status = $(id || "share-status");
    clearTimeout(status._toast);
    status.textContent = text;
    status.hidden = false;
    status.classList.remove("toast-out"); void status.offsetWidth; status.classList.add("toast");
    status._toast = setTimeout(() => status.classList.add("toast-out"), 3500);
  }
  async function share() {
    const text = shareText();
    const box = $("share-box");
    const mobile = isAndroid || isIOS;
    if (mobile && navigator.share) {
      try { await navigator.share({ text }); setAchFlag("shared", 1); return; } catch (e) { if (e && e.name === "AbortError") return; }
    }
    try {
      await navigator.clipboard.writeText(text);
      setAchFlag("shared", 1);
      box.hidden = true;
      showShareStatus(t("copied"));
    } catch (e) {
      showShareStatus(t("copyFailed"));
      box.value = text;
      box.hidden = false;
      box.select();
    }
  }

  // ---------------- grupa dnia (functions/api/group.js + D1; WEB_DAILY.md §4e) ----------------
  // Link wordami.app/g/KOD. Wynik dnia trafia na serwer tylko u osób w co najmniej jednej grupie (pid + pseudonim + wynik).
  // Serwer niedostępny albo bez bazy → panel grupy ukryty, reszta strony działa jak wcześniej.
  let groupApi = "unknown", groupRange = "day", groupPoll = 0, nickTimer = 0;
  let invite = null;          // { code, name?, lang?, error? } z adresu /g/KOD
  const groupData = {};       // kod → ostatnia odpowiedź GET
  function myPid() {
    try {
      let p = localStorage.getItem(PID_KEY);
      if (!/^[a-f0-9]{24}$/.test(p || "")) {
        const a = new Uint8Array(12); crypto.getRandomValues(a);
        p = Array.from(a, b => b.toString(16).padStart(2, "0")).join("");
        localStorage.setItem(PID_KEY, p);
      }
      return p;
    } catch (e) { return null; }
  }
  function myGroups() {
    try { const g = JSON.parse(localStorage.getItem(GROUPS_KEY) || "[]"); return Array.isArray(g) ? g.filter(x => x && C.GROUP_CODE_RE.test(x.code)) : []; }
    catch (e) { return []; }
  }
  function saveGroups(list) { try { localStorage.setItem(GROUPS_KEY, JSON.stringify(list.slice(0, 20))); } catch (e) { /* brak */ } }
  function addGroup(g) { saveGroups([{ code: g.code, name: g.name, lang: g.lang }].concat(myGroups().filter(x => x.code !== g.code))); selectGroup(g.code); }
  function selectedGroup() {
    const list = myGroups();
    let sel = null;
    try { sel = localStorage.getItem(GROUP_SEL_KEY); } catch (e) { /* brak */ }
    return list.find(g => g.code === sel) || list[0] || null;
  }
  function selectGroup(c) { try { localStorage.setItem(GROUP_SEL_KEY, c); } catch (e) { /* brak */ } }
  function langName(l) { return ORDER.includes(l) ? t("lang_" + l) : String(l || "").toUpperCase(); }
  function flagImg(l) {
    const i = el("img", "gflag");
    if (!ORDER.includes(l)) { i.hidden = true; return i; }
    i.src = "/img/flags/" + l + ".svg"; i.alt = ""; i.width = 18; i.height = 12;
    return i;
  }
  function nickForServer() { const n = myNick(); return n === t("anon") ? "" : n; }

  async function groupCall(method, data) {
    const ctrl = new AbortController(), tmo = setTimeout(() => ctrl.abort(), 6000);
    try {
      const res = method === "GET"
        ? await fetch("/api/group?" + new URLSearchParams(data), { signal: ctrl.signal, cache: "no-store" })
        : await fetch("/api/group", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(data), signal: ctrl.signal });
      let body = null;
      try { body = await res.json(); } catch (e) { /* nie JSON – np. strona zamiast funkcji */ }
      if (!body) { groupApi = "off"; return { status: 0, body: {} }; }
      if (res.status === 503 && body.error === "no-db") groupApi = "off";
      else groupApi = "ok";
      return { status: res.status, body };
    } catch (e) { return { status: 0, body: {} }; } finally { clearTimeout(tmo); }
  }
  function dayDone() { const rec = record(); return games.length > 0 && rec.games.length >= games.length && rec.games.every(st => st && st.done); }
  // Wynik dnia trafia na serwer od każdego gracza (anonimowo: losowy pid + wynik + słowa) – do rozkładu dnia; pseudonim tylko w grupach.
  let postPromise = null;   // jedno wysłanie naraz (wynik i grupy wołają to równolegle)
  function postScoreIfNeeded() {
    if (!postPromise) postPromise = postScoreNow().finally(() => { postPromise = null; });
    return postPromise;
  }
  async function postScoreNow() {
    const key = code + ":" + today, pid = myPid();
    if (!pid || !dayDone()) return;
    try { if (localStorage.getItem(GROUP_POSTED_KEY) === key) return; } catch (e) { /* brak */ }
    const tot = dayTotals();
    const body = { action: "score", pid, lang: code, day: today, score: tot.score, words: tot.words };
    if (myGroups().length) body.nick = nickForServer();
    const r = await groupCall("POST", body);
    if (r.status === 200) try { localStorage.setItem(GROUP_POSTED_KEY, key); } catch (e) { /* brak */ }
  }
  // Rozkład prawdziwych wyników dnia (functions/api/stats.js); błąd = zostają boty.
  let realDist = null, statsBusy = false;
  async function loadDist() {
    try {
      const res = await fetch("/api/stats?lang=" + code + "&day=" + today, { cache: "no-store" });
      if (!res.ok) return;
      const d = await res.json();
      if (d && Array.isArray(d.counts)) { realDist = { key: code + ":" + today, counts: d.counts }; if (screen === "result") renderCompare(); }
    } catch (e) { /* bez sieci – boty */ }
  }
  async function syncStats() {
    if (statsBusy) return;
    statsBusy = true;
    try { await postScoreIfNeeded(); await loadDist(); } finally { statsBusy = false; }
  }
  function compareData() {
    const counts = realDist && realDist.key === code + ":" + today ? realDist.counts : [];
    return C.mixScores(day.bots, counts, REAL_MIN);
  }
  async function refreshGroup() {
    const g = selectedGroup();
    if (!g || !day) { if (groupApi === "unknown") await groupCall("GET", { code: "0000000", day: today }); return renderGroups(); }
    const r = await groupCall("GET", { code: g.code, day: today, from: C.weekStart(today, day.date), pid: myPid() || "" });
    if (r.status === 200) {
      groupData[g.code] = r.body;
      if (!r.body.member || r.body.group.name !== g.name) {   // usunięty z grupy albo zmiana nazwy
        if (!r.body.member) saveGroups(myGroups().filter(x => x.code !== g.code));
        else saveGroups(myGroups().map(x => x.code === g.code ? Object.assign({}, x, { name: r.body.group.name }) : x));
      }
    } else if (r.status === 404) saveGroups(myGroups().filter(x => x.code !== g.code));
    renderGroups();
  }
  async function groupsOnResult() {
    clearInterval(groupPoll);
    await postScoreIfNeeded();
    await refreshGroup();
    groupPoll = setInterval(() => { if (screen === "result" && !document.hidden && myGroups().length) refreshGroup(); }, GROUP_POLL_MS);
  }

  let groupFormOpen = false;
  function renderGroups() {
    const box = $("groupbox");
    box.hidden = groupApi !== "ok";
    if (box.hidden) return;
    const list = myGroups(), g = selectedGroup(), data = g && groupData[g.code];
    const title = $("group-title");
    title.textContent = g ? g.name : t("groupTitle");
    if (g && g.lang) {
      const badge = el("span", "glang");
      badge.title = t("groupLangTitle", { lang: langName(g.lang) });
      badge.append(flagImg(g.lang), document.createTextNode(t("groupLang", { lang: langName(g.lang) })));
      title.append(badge);
    }
    const tabs = $("group-tabs");
    tabs.hidden = list.length < 2;
    tabs.replaceChildren(...(list.length < 2 ? [] : list.map(x => {
      const b = el("button", x.code === (g && g.code) ? "on" : "");
      b.append(flagImg(x.lang), document.createTextNode(x.name));
      b.title = t("groupLangTitle", { lang: langName(x.lang) });
      b.type = "button";
      b.addEventListener("click", () => { selectGroup(x.code); renderGroups(); refreshGroup(); });
      return b;
    })));
    $("group-range").hidden = !g;
    for (const b of $("group-range").querySelectorAll("button")) b.classList.toggle("on", b.dataset.r === groupRange);
    const ol = $("group-list");
    ol.hidden = !data;
    let hint = "";
    if (!g) { const fs = friendScore(); hint = fs ? t("groupIntroFriend", { nick: fs.nick }) : t("groupIntro"); }
    else if (data) {
      const lang = data.group.lang;
      const rows = data.members.slice().sort(groupRange === "week"
        ? (a, b) => b.week - a.week || b.weekDays - a.weekDays
        : (a, b) => (b.today ? b.today.score : -1) - (a.today ? a.today.score : -1));
      ol.replaceChildren(...rows.map(m => {
        const li = el("li", (m.me ? "me" : "") + (groupRange === "day" && !m.today ? " none" : ""));
        const nick = (m.nick && !C.isOffensive(m.nick)) ? m.nick : t("anon");
        li.append(el("span", "nick", nick + (m.me ? " " + t("challengeYou") : "")));
        let pts;
        if (groupRange === "week") pts = t("points", { score: m.week.toLocaleString(locale()) }) + " · " + tp("days", m.weekDays);
        else pts = m.today ? t("points", { score: m.today.score.toLocaleString(locale()) }) + " · " + tp("words", m.today.words) : t("groupNoScore");
        if (m.streak >= 2) pts += " · " + t("groupStreak", { days: tp("days", m.streak) });
        li.append(el("span", "pts", pts));
        if (data.group.owner && !m.me) {
          const k = el("button", "kick", "×");
          k.type = "button";
          k.title = t("groupKick"); k.setAttribute("aria-label", t("groupKick") + ": " + nick);
          k.addEventListener("click", async () => {
            if (!window.confirm(t("groupKickConfirm", { nick }))) return;
            await groupCall("POST", { action: "kick", pid: myPid(), code: g.code, member: m.id });
            refreshGroup();
          });
          li.append(k);
        }
        return li;
      }));
      if (data.members.length < 2) hint = t("groupEmpty");
      else if (lang !== code) hint = t("groupOtherLang", { lang: BOARD_LANG_NAMES[lang] || lang.toUpperCase() });
    }
    // kilka linii (\n) = lista punktów, jedna linia = zwykły tekst
    const lines = hint ? hint.split("\n") : [];
    if (lines.length > 1) {
      const ul = el("ul", "hintlist");
      lines.forEach(l => ul.appendChild(el("li", "", l)));
      $("group-hint").replaceChildren(ul);
    } else $("group-hint").textContent = hint;
    $("group-hint").hidden = !hint;
    $("btn-group-invite").hidden = !g;
    const form = $("group-form");
    form.hidden = !(!g || groupFormOpen);
    $("group-name").placeholder = t("groupNamePlaceholder");
    $("group-create-lang").replaceChildren(flagImg(code), document.createTextNode(t("groupCreateLang", { lang: langName(code) })));
    $("btn-group-new").hidden = !g || groupFormOpen;
    $("btn-group-leave").hidden = !g;
  }

  async function createGroup(e) {
    e.preventDefault();
    const name = C.sanitizeGroupName($("group-name").value);
    if (!name) { $("group-name").focus(); return; }
    if (C.isOffensive(name)) return showShareStatus(t("groupBadName"), "group-status");
    const pid = myPid();
    if (!pid) return showShareStatus(t("groupError"), "group-status");
    const r = await groupCall("POST", { action: "create", pid, nick: nickForServer(), name, lang: code });
    if (r.status !== 200) return showShareStatus(t(r.status === 422 ? "groupBadName" : r.status === 429 ? "groupLimit" : "groupError"), "group-status");
    $("group-name").value = "";
    groupFormOpen = false;
    addGroup(r.body);
    setAchFlag("group", 1);
    await postScoreIfNeeded();
    await refreshGroup();
    showShareStatus(t("groupCreated"), "group-status");
  }
  async function inviteToGroup() {
    const g = selectedGroup();
    if (!g) return;
    const url = "https://wordami.app/g/" + g.code;
    const text = t("groupInviteText", { name: g.name, url, lang: langName(g.lang) });
    if ((isAndroid || isIOS) && navigator.share) {
      try { await navigator.share({ text }); return; } catch (e) { if (e && e.name === "AbortError") return; }
    }
    try { await navigator.clipboard.writeText(text); showShareStatus(t("groupInviteCopied"), "group-status"); }
    catch (e) { window.prompt(t("copyFailed"), url); }
  }
  async function leaveGroup() {
    const g = selectedGroup();
    if (!g || !window.confirm(t("groupLeaveConfirm", { name: g.name }))) return;
    await groupCall("POST", { action: "leave", pid: myPid(), code: g.code });
    saveGroups(myGroups().filter(x => x.code !== g.code));
    delete groupData[g.code];
    try { localStorage.removeItem(GROUP_SEL_KEY); } catch (e) { /* brak */ }
    refreshGroup();
  }
  // Wejście z linku /g/KOD: odczyt grupy (nazwa, język planszy) przed wczytaniem dnia, potem dołączenie.
  async function loadInvite() {
    const r = await groupCall("GET", { code: invite.code, day: Math.max(1, today), pid: myPid() || "" });
    if (r.status === 200) {
      invite.name = r.body.group.name;
      invite.lang = r.body.group.lang;
      if (availableLangs().includes(invite.lang)) code = invite.lang;
    } else if (r.status === 404 || r.status === 400) invite.error = "groupNotFound";
    else invite.error = groupApi === "off" ? null : "groupError";
  }
  async function joinInvite() {
    if (!invite || !invite.name) return;
    const pid = myPid();
    if (!pid) return;
    const r = await groupCall("POST", { action: "join", pid, nick: nickForServer(), code: invite.code });
    if (r.status === 200) {
      addGroup(r.body);
      setAchFlag("group", 1);
      try { history.replaceState(null, "", "/"); } catch (e) { /* brak */ }
      if (screen === "result") groupsOnResult();
    } else if (r.status === 409) invite.error = "groupFull";
    if (screen === "game" && gameState === "intro") renderIntro();
  }

  // ---------------- zachęta do aplikacji ----------------
  const ua = navigator.userAgent || "";
  const isAndroid = /Android/i.test(ua);
  const isIOS = /iPhone|iPad|iPod/i.test(ua) || (/Macintosh/.test(ua) && navigator.maxTouchPoints > 1);
  const isInApp = /FBAN|FBAV|FB_IAB|Instagram|Messenger|TikTok|musical_ly|Line\/|; wv\)/i.test(ua);

  function playUrl(campaign) {
    return "https://play.google.com/store/apps/details?id=" + PACKAGE + "&referrer=" +
      encodeURIComponent("utm_source=wordami_web&utm_campaign=" + campaign);
  }
  function setupAppButtons(campaign) {
    const btn = $("btn-play");
    btn.href = playUrl(campaign);
    btn.hidden = isIOS;
    $("not-android").hidden = isAndroid;
    $("in-app-browser").hidden = !(isAndroid && isInApp);
  }

  // ---------------- dźwięki (klipy z gry, ładowane po pierwszym dotknięciu) ----------------
  const sound = (function () {
    const files = { tap: "/sounds/tap.mp3", word: "/sounds/word.mp3", wrong: "/sounds/wrong.mp3", end: "/sounds/end.mp3",
      tick: "/sounds/tick.mp3", shuffle: "/sounds/shuffle.mp3" };
    const cache = {};
    let enabled = true, unlocked = false;
    try { enabled = localStorage.getItem(SOUND_KEY) !== "off"; } catch (e) { /* brak */ }
    function get(name) {
      if (!cache[name]) { cache[name] = new Audio(files[name]); cache[name].preload = "auto"; }
      return cache[name];
    }
    return {
      unlock() { if (!unlocked) { unlocked = true; Object.keys(files).forEach(get); } },
      play(name, step) {
        if (!enabled || !unlocked) return;
        const a = get(name);
        try {
          a.currentTime = 0;
          if (name === "tap") { a.preservesPitch = false; a.playbackRate = Math.min(1.6, 1 + 0.05 * ((step || 1) - 1)); }
          const p = a.play();
          if (p && p.catch) p.catch(() => {});
        } catch (e) { /* brak dźwięku */ }
      },
      get enabled() { return enabled; },
      toggle() {
        enabled = !enabled;
        try { localStorage.setItem(SOUND_KEY, enabled ? "on" : "off"); } catch (e) { /* brak */ }
        return enabled;
      }
    };
  })();

  function canVibrate() { return !!navigator.vibrate && (isAndroid || isIOS); }
  function vibrateOn() {
    if (!navigator.vibrate) return false;
    try { return localStorage.getItem(VIBRATE_KEY) !== "off"; } catch (e) { return true; }
  }
  function renderVibrateButton() {
    const b = $("btn-vibrate");
    b.hidden = !canVibrate();
    b.setAttribute("aria-pressed", String(vibrateOn()));
    b.setAttribute("aria-label", t("vibration"));
    b.title = t("vibration");
    $("vibe-waves").style.display = vibrateOn() ? "" : "none";
    $("vibe-off").style.display = vibrateOn() ? "none" : "";
  }
  function renderSoundButton() {
    const b = $("btn-sound");
    b.setAttribute("aria-pressed", String(sound.enabled));
    b.setAttribute("aria-label", t("sound"));
    $("sound-waves").style.display = sound.enabled ? "" : "none";
    b.title = t("sound");
  }

  // ---------------- debug (TYMCZASOWE, do testów właściciela) ----------------
  // Tylko z ?debug albo #debug w adresie: przycisk kasuje zapis dzisiejszej planszy bieżącego języka (wynik i dzień serii)
  // i przeładowuje stronę. Gracze bez ?debug go nie widzą. Usunąć po testach (Docs/AI/WEB_DAILY.md §5).
  function setupDebugReset() {
    if (!new URLSearchParams(location.search).has("debug") && location.hash !== "#debug") return;
    const b = el("button", "btn secondary", t("debugReset"));
    b.type = "button";
    b.style.margin = "4px auto 8px";
    b.style.display = "block";
    b.dataset.i18n = "debugReset";
    b.addEventListener("click", () => {
      delete store.plays[code + ":" + today];
      try { localStorage.removeItem(ACH_KEY); localStorage.removeItem(ACH_FLAGS_KEY); } catch (e) { /* brak */ }
      if (!Object.keys(store.plays).some(k => k.endsWith(":" + today))) store.done = store.done.filter(n => n !== today);
      saveStore();
      location.reload();
    });
    document.querySelector("main.daily").prepend(b);
  }

  // ---------------- warianty wyglądu (do wyboru przez właściciela) ----------------
  // body[data-v] = wariant bieżącego ekranu; style w daily.css („WARIANTY WYGLĄDU”). Domyślnie C (od 2026-12-22); wybór z przełącznika
  // (tylko ?debug / #debug) zapisany w localStorage tej przeglądarki. Po decyzji: zostawić wybrane style, resztę usunąć.
  let design = { intro: "c", play: "c", result: "c", skin: "brand" };   // domyślnie wariant C we wszystkich ekranach (decyzja właściciela 2026-12-22)
  try { Object.assign(design, JSON.parse(localStorage.getItem(DESIGN_KEY) || "{}")); } catch (e) { /* domyślne */ }
  function designKey() { return screen === "result" ? "result" : screen === "game" ? gameState : "intro"; }
  function applyDesign() {
    const v = design[designKey()];
    document.body.dataset.v = DESIGN_VARIANTS.includes(v) ? v : "a";
    document.body.dataset.skin = SKINS.includes(design.skin) ? design.skin : "brand";
    const box = document.querySelector(".designer");
    if (box) for (const row of box.querySelectorAll(".row")) {
      row.classList.toggle("now", row.dataset.key === designKey());
      for (const b of row.querySelectorAll("button")) b.setAttribute("aria-pressed", String(b.dataset.v === design[row.dataset.key]));
    }
  }
  function setupDesignSwitcher() {
    if (!new URLSearchParams(location.search).has("debug") && location.hash !== "#debug") return;
    const box = el("aside", "designer");
    const h = el("h3");
    const title = el("span", "", t("designTitle"));
    title.dataset.i18n = "designTitle";
    const min = el("button", "", "–");
    min.type = "button";
    min.addEventListener("click", () => { box.classList.toggle("min"); min.textContent = box.classList.contains("min") ? "+" : "–"; });
    h.append(title, min);
    box.appendChild(h);
    for (const [key, label] of [["intro", "designIntro"], ["play", "designPlay"], ["result", "designResult"]]) {
      const row = el("div", "row");
      row.dataset.key = key;
      const name = el("span", "", t(label));
      name.dataset.i18n = label;
      const opts = el("div", "opts");
      for (const v of DESIGN_VARIANTS) {
        const b = el("button", "", v.toUpperCase());
        b.type = "button";
        b.dataset.v = v;
        b.addEventListener("click", () => {
          design[key] = v;
          try { localStorage.setItem(DESIGN_KEY, JSON.stringify(design)); } catch (e) { /* tylko na tę wizytę */ }
          applyDesign();
        });
        opts.appendChild(b);
      }
      row.append(name, opts);
      box.appendChild(row);
    }
    // skórka kostek – wspólna dla wszystkich ekranów
    const skinRow = el("div", "row");
    const skinName = el("span", "", t("designSkin"));
    skinName.dataset.i18n = "designSkin";
    const sel = el("select");
    const names = t("skins").split("|").map(x => x.trim());
    SKINS.forEach((k, i) => { const o = el("option", "", names[i] || k); o.value = k; sel.appendChild(o); });
    sel.value = SKINS.includes(design.skin) ? design.skin : "brand";
    sel.addEventListener("change", () => {
      design.skin = sel.value;
      try { localStorage.setItem(DESIGN_KEY, JSON.stringify(design)); } catch (e) { /* tylko na tę wizytę */ }
      applyDesign();
    });
    skinRow.append(skinName, sel);
    box.appendChild(skinRow);
    const legend = el("p", "legend", t("designLegend"));
    legend.dataset.i18n = "designLegend";
    box.appendChild(legend);
    document.body.appendChild(box);
    applyDesign();
  }

  // ---------------- start ----------------
  function rerender() {
    document.title = t("pageTitle");
    $("header-app").href = playUrl("daily_header");
    $("tap-hint-close").setAttribute("aria-label", t("close"));
    renderSoundButton();
    renderVibrateButton();
    if (screen === "result") renderResult(false);
    else if (screen === "game" && gameState === "intro") renderIntro();
    else if (screen === "game") $("gameof").textContent = games.length > 1 ? t("gameOf", { g: current + 1, count: games.length }) : "";
  }

  document.addEventListener("DOMContentLoaded", () => {
    window.WordamiI18n.init(TEXT, rerender);
    if (!C || !CFG || !CFG.epoch || !CFG.langs) { $("loading-text").textContent = t("loadError"); return; }
    today = Math.max(1, C.dayNumber(CFG.epoch, new Date()));
    const m = /^\/d\/(\d{1,5})(?:\/([a-z]{2}))?\/?$/.exec(location.pathname);
    if (m) friend = { n: Number(m[1]), lang: m[2] || null };
    const wp = new URLSearchParams(location.search).get("w");
    if (friend && wp) friend.chain = C.decodeChallenge(wp);
    const sp = new URLSearchParams(location.search).get("s");
    if (friend && /^[a-f0-9]{8}$/.test(sp || "")) friend.sender = sp;
    const gm = /^\/g\/([A-Za-z0-9]{7})\/?$/.exec(location.pathname);
    if (gm && C.GROUP_CODE_RE.test(gm[1].toUpperCase())) invite = { code: gm[1].toUpperCase() };
    pruneStore();
    code = pickBoardLang();
    if (!code) { $("loading-text").textContent = t("noBoard"); return; }

    const wrap = $("boardwrap");
    wrap.addEventListener("pointerdown", onDown);
    wrap.addEventListener("pointermove", onMove);
    wrap.addEventListener("pointerup", onUp);
    wrap.addEventListener("pointercancel", onUp);
    wrap.addEventListener("contextmenu", e => e.preventDefault());
    $("btn-start").addEventListener("click", () => { sound.unlock(); startGame(introGame, false); });
    const fin = $("btn-finish");
    fin.addEventListener("pointerdown", holdStart);
    for (const ev of ["pointerup", "pointerleave", "pointercancel"]) fin.addEventListener(ev, holdEnd);
    fin.addEventListener("contextmenu", e => e.preventDefault());
    $("btn-share").addEventListener("click", share);
    $("btn-sound").addEventListener("click", () => { sound.toggle(); renderSoundButton(); });
    $("btn-vibrate").addEventListener("click", () => {
      const on = !vibrateOn();
      try { localStorage.setItem(VIBRATE_KEY, on ? "on" : "off"); } catch (e) { /* tylko na tę wizytę */ }
      if (on) { try { navigator.vibrate(30); } catch (e) { /* brak */ } }
      renderVibrateButton();
    });
    $("tap-hint-close").addEventListener("click", closeTapHint);
    $("btn-scoring").addEventListener("click", () => { scoringOpen = !scoringOpen; renderScoring(); });
    $("nick").addEventListener("input", () => {
      try { localStorage.setItem(NICK_KEY, C.sanitizeNick($("nick").value)); } catch (e) { /* tylko na tę wizytę */ }
      renderChallenge();
      const raw = C.sanitizeNick($("nick").value);
      if (raw && C.isOffensive(raw)) showShareStatus(t("groupBadNick"), "group-status");
      clearTimeout(nickTimer);
      if (myGroups().length && groupApi === "ok") nickTimer = setTimeout(async () => {
        const pid = myPid();
        if (pid) { await groupCall("POST", { action: "nick", pid, nick: nickForServer() }); refreshGroup(); }
      }, 1200);
    });
    for (const b of $("stats-range").querySelectorAll("button"))
      b.addEventListener("click", () => { statsRange = b.dataset.r; renderStatsRange(); alignResult(); });
    $("group-form").addEventListener("submit", createGroup);
    $("btn-group-invite").addEventListener("click", inviteToGroup);
    $("btn-group-leave").addEventListener("click", leaveGroup);
    $("btn-group-new").addEventListener("click", () => { groupFormOpen = true; renderGroups(); $("group-name").focus(); });
    for (const b of $("group-range").querySelectorAll("button"))
      b.addEventListener("click", () => { groupRange = b.dataset.r; renderGroups(); });
    $("hist-unplayed").addEventListener("change", () => {
      try { localStorage.setItem(HIST_UNPLAYED_KEY, $("hist-unplayed").checked ? "1" : "0"); } catch (e) { /* tylko na tę wizytę */ }
      renderHistory(C.streak(store.done, today));
    });
    document.addEventListener("visibilitychange", () => { if (!document.hidden && playing) tick(); });
    window.addEventListener("resize", () => { alignClock(); alignResult(); });
    $("btn-ach-more").addEventListener("click", () => { achExpanded = !achExpanded; alignResult(); });
    // panele, których wysokość wyznacza układ wyniku (np. „Znajomi” rośnie po wczytaniu grupy) → wyrównanie od nowa
    if (window.ResizeObserver) {
      let raf = 0;
      const ro = new ResizeObserver(() => { cancelAnimationFrame(raf); raf = requestAnimationFrame(alignResult); });
      for (const sel of ["#mystats-panel", "#challenge-panel", ".resmain", ".appcard", ".compare"]) { const n = document.querySelector("#s-result " + sel); if (n) ro.observe(n); }
    }
    window.addEventListener("resize", () => { if (screen === "game") { fitRings(); alignPanels(); if (path.length) drawPath(); } });
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(() => { alignPanels(); alignClock(); });
    setupDebugReset();
    setupDesignSwitcher();
    if (new URLSearchParams(location.search).has("debug") || location.hash === "#debug") debugSamples = true;
    applyDesign();
    rerender();
    renderClock();
    setInterval(renderClock, 1000);
    if (invite) loadInvite().then(() => { loadDay(); joinInvite(); });
    else loadDay();
  });
})();

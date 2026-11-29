// ===== Language picker (top left of the title screen): a ▾ button that opens a vertical list =====
// Menu text is written in English; every bit of text on screen is looked up here and swapped for the chosen language.
const LANGS = { en: 'English', fr: 'Français', es: 'Español', pt: 'Português', nl: 'Nederlands', de: 'Deutsch', id: 'Bahasa Indonesia', sw: 'Kiswahili', tr: 'Türkçe', ru: 'Русский', zh: '中文（繁體）', ja: '日本語', ko: '한국어', ar: 'العربية' };
const LANG_ORDER = ['fr', 'es', 'nl', 'zh', 'ja', 'ko', 'de', 'ar', 'sw', 'id', 'pt', 'ru', 'tr']; // order of the translations in each TR entry (ko/de/ar come from TR2, sw/id from TR3, pt/ru/tr from TR4)
const LANG_HTML = { zh: 'zh-Hant' };
let LANG = localStorage.getItem('mpc_lang') || 'en';
if (!LANGS[LANG]) LANG = 'en';
// English → [French, Spanish, Dutch, Chinese (Traditional), Japanese]
const TR = {
  // account screen
  'Welcome to MPC Smash': ['Bienvenue dans MPC Smash', 'Bienvenido a MPC Smash', 'Welkom bij MPC Smash', '歡迎來到 MPC Smash', 'MPC Smash へようこそ'],
  'Do you have an account?': ['As-tu un compte ?', '¿Tienes una cuenta?', 'Heb je een account?', '你有帳號嗎？', 'アカウントを持っていますか？'],
  'Log in': ['Se connecter', 'Iniciar sesión', 'Inloggen', '登入', 'ログイン'],
  'Create an account': ['Créer un compte', 'Crear una cuenta', 'Account aanmaken', '建立帳號', 'アカウントを作成'],
  'Ignore': ['Ignorer', 'Ignorar', 'Overslaan', '略過', 'スキップ'],
  'An account keeps your unlocked fighters and names. Playing on another computer? Use a save code.': ['Un compte garde tes combattants débloqués et tes noms. Tu joues sur un autre ordinateur ? Utilise un code de sauvegarde.', 'Una cuenta guarda tus luchadores desbloqueados y tus nombres. ¿Juegas en otro ordenador? Usa un código de guardado.', 'Een account bewaart je vrijgespeelde vechters en namen. Speel je op een andere computer? Gebruik een opslagcode.', '帳號會保存你解鎖的角色和名字。在另一台電腦上玩？請使用存檔碼。', 'アカウントには解放したファイターと名前が保存されます。別のパソコンで遊ぶ？セーブコードを使ってください。'],
  'I have a save code': ["J'ai un code de sauvegarde", 'Tengo un código de guardado', 'Ik heb een opslagcode', '我有存檔碼', 'セーブコードを持っています'],
  'Enter your save code': ['Entre ton code de sauvegarde', 'Introduce tu código de guardado', 'Voer je opslagcode in', '輸入你的存檔碼', 'セーブコードを入力'],
  'Get it on your other computer: title screen →': ['Récupère-le sur ton autre ordinateur : écran titre →', 'Consíguelo en tu otro ordenador: pantalla de título →', 'Haal hem op je andere computer: titelscherm →', '在另一台電腦上取得：標題畫面 →', '別のパソコンで取得：タイトル画面 →'],
  'Save code': ['Code de sauvegarde', 'Código de guardado', 'Opslagcode', '存檔碼', 'セーブコード'],
  'Load my progress': ['Charger ma progression', 'Cargar mi progreso', 'Mijn voortgang laden', '載入我的進度', '進行状況を読み込む'],
  'Name': ['Nom', 'Nombre', 'Naam', '名字', '名前'], 'Password': ['Mot de passe', 'Contraseña', 'Wachtwoord', '密碼', 'パスワード'],
  'Repeat password': ['Répéter le mot de passe', 'Repetir contraseña', 'Herhaal wachtwoord', '再次輸入密碼', 'パスワード（確認）'],
  'Back': ['Retour', 'Atrás', 'Terug', '返回', '戻る'],
  // title screen
  'Playing as': ['Joueur :', 'Jugando como', 'Speler:', '目前玩家', 'プレイヤー：'], 'Guest': ['Invité', 'Invitado', 'Gast', '訪客', 'ゲスト'],
  'Switch': ['Changer', 'Cambiar', 'Wisselen', '切換', '切り替え'],
  'Maastrichtse Penguin Club presents': ['Le Maastrichtse Penguin Club présente', 'El Maastrichtse Penguin Club presenta', 'Maastrichtse Penguin Club presenteert', 'Maastrichtse Penguin Club 呈獻', 'Maastrichtse Penguin Club プレゼンツ'],
  'Brawl at Magisch Maastricht': ['Bagarre à Magisch Maastricht', 'Pelea en Magisch Maastricht', 'Knokken op Magisch Maastricht', '在 Magisch Maastricht 大亂鬥', 'Magisch Maastricht で大乱闘'],
  '2 Players': ['2 joueurs', '2 jugadores', '2 spelers', '雙人對戰', '2人対戦'], 'Vs Bot': ['Contre le bot', 'Contra el bot', 'Tegen de bot', '對戰電腦', 'CPU と対戦'],
  'Player 1 plays with:': ['Le joueur 1 joue avec :', 'El jugador 1 juega con:', 'Speler 1 speelt met:', '玩家 1 使用：', 'プレイヤー1の操作：'],
  'Keyboard': ['Clavier', 'Teclado', 'Toetsenbord', '鍵盤', 'キーボード'],
  'Controller': ['Manette', 'Mando', 'Controller', '控制器', 'コントローラー'],
  'Player 1': ['Joueur 1', 'Jugador 1', 'Speler 1', '玩家 1', 'プレイヤー1'], 'Player 2': ['Joueur 2', 'Jugador 2', 'Speler 2', '玩家 2', 'プレイヤー2'],
  'Player 1 · Controller': ['Joueur 1 · Manette', 'Jugador 1 · Mando', 'Speler 1 · Controller', '玩家 1 · 控制器', 'プレイヤー1 · コントローラー'],
  'Player 2 plays with:': ['Le joueur 2 joue avec :', 'El jugador 2 juega con:', 'Speler 2 speelt met:', '玩家 2 使用：', 'プレイヤー2の操作：'],
  'Player 2 · Controller': ['Joueur 2 · Manette', 'Jugador 2 · Mando', 'Speler 2 · Controller', '玩家 2 · 控制器', 'プレイヤー2 · コントローラー'],
  'Connect a second controller': ['Connecte une deuxième manette', 'Conecta un segundo mando', 'Sluit een tweede controller aan', '請連接第二個控制器', '2台目のコントローラーを接続してください'],
  '✓ Controller connected': ['✓ Manette connectée', '✓ Mando conectado', '✓ Controller verbonden', '✓ 控制器已連接', '✓ コントローラー接続済み'],
  'Connect the controller and press any button': ['Connecte la manette et appuie sur un bouton', 'Conecta el mando y pulsa un botón', 'Sluit de controller aan en druk op een knop', '連接控制器並按任意按鈕', 'コントローラーを接続してボタンを押してください'],
  'move ·': ['bouger ·', 'mover ·', 'bewegen ·', '移動 ·', '移動 ·'], 'jump ·': ['sauter ·', 'saltar ·', 'springen ·', '跳躍 ·', 'ジャンプ ·'],
  'drop / fast fall': ['descendre / chute rapide', 'bajar / caída rápida', 'naar beneden / snel vallen', '下穿 / 急速下落', 'すり抜け / 急降下'],
  'attack ·': ['attaque ·', 'ataque ·', 'aanval ·', '攻擊 ·', '攻撃 ·'],
  'neutral special · hold': ['spécial neutre · maintenir', 'especial neutro · mantén', 'neutrale special · ingedrukt houden', '通常必殺技 · 按住', '通常必殺ワザ · 長押し'],
  'smash': ['smash', 'smash', 'smash', '猛擊', 'スマッシュ'], 'hold': ['maintenir', 'mantén', 'ingedrukt houden', '按住', '長押し'],
  'shield (in air: air dodge) ·': ["bouclier (en l'air : esquive aérienne) ·", 'escudo (en el aire: esquiva aérea) ·', 'schild (in de lucht: ontwijken) ·', '護盾（空中：空中閃避）·', 'シールド（空中：空中回避）·'],
  'grab': ['saisie', 'agarre', 'grijpen', '抓取', 'つかみ'], 'grab ·': ['saisie ·', 'agarre ·', 'grijpen ·', '抓取 ·', 'つかみ ·'],
  'pause': ['pause', 'pausa', 'pauze', '暫停', 'ポーズ'],
  '(or Num 1 / 2 / 3)': ['(ou Num 1 / 2 / 3)', '(o Num 1 / 2 / 3)', '(of Num 1 / 2 / 3)', '（或 Num 1 / 2 / 3）', '（または Num 1 / 2 / 3）'],
  'left stick / D-pad move ·': ['stick gauche / croix : bouger ·', 'stick izquierdo / cruceta: mover ·', 'linkerstick / D-pad bewegen ·', '左搖桿 / 十字鍵 移動 ·', '左スティック / 十字ボタン 移動 ·'],
  'jump · stick down drop': ['sauter · stick en bas : descendre', 'saltar · stick abajo: bajar', 'springen · stick omlaag: naar beneden', '跳躍 · 搖桿下：下穿', 'ジャンプ · スティック下：すり抜け'],
  'neutral special (stick +': ['spécial neutre (stick +', 'especial neutro (stick +', 'neutrale special (stick +', '通常必殺技（搖桿 +', '通常必殺ワザ（スティック +'],
  'for side / up / down) · right stick smash': ['pour côté / haut / bas) · stick droit : smash', 'para lado / arriba / abajo) · stick derecho: smash', 'voor opzij / omhoog / omlaag) · rechterstick smash', '為側 / 上 / 下）· 右搖桿 猛擊', 'で横 / 上 / 下）· 右スティック スマッシュ'],
  'Attack alone is a quick jab;': ["L'attaque seule est un petit coup rapide ;", 'El ataque solo es un golpe rápido;', 'Alleen aanval is een snelle stoot;', '單按攻擊是快速刺拳；', '攻撃だけで素早いジャブ；'],
  'left/right + attack': ['gauche/droite + attaque', 'izquierda/derecha + ataque', 'links/rechts + aanval', '左/右 + 攻擊', '左/右 + 攻撃'],
  'is a lunging side attack.': ['est une attaque latérale en fente.', 'es un ataque lateral con impulso.', 'is een uitvallende zijaanval.', '是向前突進的側面攻擊。', 'は踏み込む横攻撃。'],
  'Up + attack': ['Haut + attaque', 'Arriba + ataque', 'Omhoog + aanval', '上 + 攻擊', '上 + 攻撃'],
  'uppercuts,': ['fait un uppercut,', 'hace un gancho hacia arriba,', 'is een uppercut,', '是上鉤拳，', 'はアッパー、'],
  'down + attack': ['bas + attaque', 'abajo + ataque', 'omlaag + aanval', '下 + 攻擊', '下 + 攻撃'],
  'in the air spikes.': ["en l'air frappe vers le bas.", 'en el aire golpea hacia abajo.', 'in de lucht slaat naar beneden.', '在空中向下重擊。', 'は空中でメテオ。'],
  'Hold smash': ['Maintiens smash', 'Mantén smash', 'Houd smash ingedrukt', '按住猛擊', 'スマッシュを長押し'],
  'to charge: the longer you hold, the harder it hits (add up or down to aim).': ['pour charger : plus tu maintiens, plus ça frappe fort (ajoute haut ou bas pour viser).', 'para cargar: cuanto más lo mantienes, más fuerte golpea (añade arriba o abajo para apuntar).', 'om op te laden: hoe langer je vasthoudt, hoe harder hij raakt (voeg omhoog of omlaag toe om te richten).', '來蓄力：按得越久，打得越重（加上或下來瞄準）。', 'でため：長く押すほど強くなる（上か下で狙いを変える）。'],
  'Up + special': ['Haut + spécial', 'Arriba + especial', 'Omhoog + special', '上 + 必殺技', '上 + 必殺ワザ'],
  'is your recovery;': ['est ta récupération ;', 'es tu recuperación;', 'is je terugkeer;', '是你的回場招式；', 'は復帰ワザ；'],
  'left/right + special': ['gauche/droite + spécial', 'izquierda/derecha + especial', 'links/rechts + special', '左/右 + 必殺技', '左/右 + 必殺ワザ'],
  'and': ['et', 'y', 'en', '和', 'と'],
  'down + special': ['bas + spécial', 'abajo + especial', 'omlaag + special', '下 + 必殺技', '下 + 必殺ワザ'],
  'are two more moves for every fighter. Two secret fighters can be unlocked.': ['sont deux coups de plus pour chaque combattant. Des combattants secrets peuvent être débloqués.', 'son dos movimientos más para cada luchador. Se pueden desbloquear luchadores secretos.', 'zijn nog twee aanvallen voor elke vechter. Er zijn geheime vechters vrij te spelen.', '是每個角色的另外兩招。可以解鎖隱藏角色。', 'は全ファイター共通のもう2つのワザ。隠しファイターも解放できます。'],
  'pauses.': ['met en pause.', 'pausa el juego.', 'pauzeert.', '暫停遊戲。', 'でポーズ。'],
  // fighter select
  'Pick your': ['Choisis ton', 'Elige tu', 'Kies je', '選擇你的', 'えらべ'], 'fighter': ['combattant', 'luchador', 'vechter', '角色', 'ファイター'],
  'Stocks': ['Vies', 'Vidas', 'Levens', '生命數', 'ストック'], 'Bot level': ['Niveau du bot', 'Nivel del bot', 'Botniveau', '電腦難度', 'CPU レベル'],
  'Easy': ['Facile', 'Fácil', 'Makkelijk', '簡單', 'かんたん'], 'Medium': ['Moyen', 'Medio', 'Gemiddeld', '普通', 'ふつう'], 'Hard': ['Difficile', 'Difícil', 'Moeilijk', '困難', 'むずかしい'],
  'Random': ['Aléatoire', 'Aleatorio', 'Willekeurig', '隨機', 'ランダム'], 'FIGHT!': ['COMBAT !', '¡LUCHA!', 'VECHTEN!', '開戰！', 'ファイト！'],
  '✓ Ready!': ['✓ Prêt !', '✓ ¡Listo!', '✓ Klaar!', '✓ 準備好了！', '✓ 準備OK！'],
  '✓ Ready! (secret random pick)': ['✓ Prêt ! (choix aléatoire secret)', '✓ ¡Listo! (elección aleatoria secreta)', '✓ Klaar! (geheime willekeurige keuze)', '✓ 準備好了！（秘密隨機選擇）', '✓ 準備OK！（ひみつのランダム）'],
  'Power': ['Force', 'Fuerza', 'Kracht', '力量', 'パワー'], 'Speed': ['Vitesse', 'Velocidad', 'Snelheid', '速度', 'スピード'], 'Weight': ['Poids', 'Peso', 'Gewicht', '重量', '重さ'],
  'Neutral special:': ['Spécial neutre :', 'Especial neutro:', 'Neutrale special:', '通常必殺技：', '通常必殺ワザ：'],
  'Up special:': ['Spécial haut :', 'Especial arriba:', 'Omhoog special:', '上必殺技：', '上必殺ワザ：'],
  'Side special:': ['Spécial côté :', 'Especial lateral:', 'Zij special:', '側必殺技：', '横必殺ワザ：'],
  'Down special:': ['Spécial bas :', 'Especial abajo:', 'Omlaag special:', '下必殺技：', '下必殺ワザ：'],
  // stage select
  'Choose the': ['Choisis', 'Elige', 'Kies de', '選擇', 'えらべ'], 'arena': ["l'arène", 'la arena', 'arena', '場地', 'ステージ'],
  'Stage size:': ["Taille de l'arène :", 'Tamaño del escenario:', 'Grootte arena:', '場地大小：', 'ステージの大きさ：'],
  'Small': ['Petite', 'Pequeño', 'Klein', '小', '小'], 'Big': ['Grande', 'Grande', 'Groot', '大', '大'],
  '♪ Music:': ['♪ Musique :', '♪ Música:', '♪ Muziek:', '♪ 音樂：', '♪ 音楽：'], 'Stage theme': ["Thème de l'arène", 'Tema del escenario', 'Arenathema', '場地主題曲', 'ステージのテーマ'],
  'No music': ['Pas de musique', 'Sin música', 'Geen muziek', '無音樂', '音楽なし'],
  'Each arena picks its own song': ['Chaque arène choisit sa chanson', 'Cada escenario elige su canción', 'Elke arena kiest zijn eigen nummer', '每個場地有自己的歌', 'ステージごとに曲が決まる'],
  'Just the sound of the fight': ['Juste le bruit du combat', 'Solo el sonido de la pelea', 'Alleen het geluid van het gevecht', '只有戰鬥的聲音', '戦いの音だけ'],
  'Maastricht carnival: oompah brass, tuba and big drum': ['Carnaval de Maastricht : fanfare, tuba et grosse caisse', 'Carnaval de Maastricht: metales, tuba y bombo', 'Maastrichtse carnaval: hoempa-blaasmuziek, tuba en grote trom', '馬斯垂克嘉年華：銅管、低音號和大鼓', 'マーストリヒトのカーニバル：ブラス、チューバ、大太鼓'],
  'Dark and dramatic, for the last stock': ['Sombre et dramatique, pour la dernière vie', 'Oscura y dramática, para la última vida', 'Duister en dramatisch, voor het laatste leven', '黑暗又激昂，最後一條命專用', 'ダークでドラマチック、最後のストックに'],
  'Steel drums, shakers and a sunny beat': ['Steel drums, maracas et un rythme ensoleillé', 'Tambores de acero, maracas y un ritmo soleado', 'Steeldrums, shakers en een zonnig ritme', '鋼鼓、沙鈴和陽光節奏', 'スチールドラム、シェイカー、陽気なビート'],
  'Singing bowl, soft koto and shakuhachi flute': ['Bol chantant, koto doux et flûte shakuhachi', 'Cuenco tibetano, koto suave y flauta shakuhachi', 'Klankschaal, zachte koto en shakuhachi-fluit', '頌缽、柔和古箏和尺八', 'シンギングボウル、やさしい琴、尺八'],
  'Jingling sleigh bells and a cosy winter tune': ["Clochettes de traîneau et un air d'hiver douillet", 'Cascabeles de trineo y una melodía de invierno', 'Rinkelende arrenslee-belletjes en een gezellig winterdeuntje', '叮噹雪橇鈴和溫暖的冬日旋律', 'そりの鈴と心温まる冬のメロディー'],
  'Change': ['Changer', 'Cambiar', 'Wijzigen', '更換', '変更'], 'Random stage': ['Arène aléatoire', 'Escenario aleatorio', 'Willekeurige arena', '隨機場地', 'ランダムステージ'],
  'browse ·': ['parcourir ·', 'explorar ·', 'bladeren ·', '瀏覽 ·', 'えらぶ ·'], 'fight ·': ['combattre ·', 'luchar ·', 'vechten ·', '開戰 ·', 'ファイト ·'],
  'back ·': ['retour ·', 'atrás ·', 'terug ·', '返回 ·', '戻る ·'],
  'music ·': ['musique ·', 'música ·', 'muziek ·', '音樂 ·', '音楽 ·'], 'stage size': ["taille de l'arène", 'tamaño del escenario', 'grootte arena', '場地大小', 'ステージの大きさ'],
  'or': ['ou', 'o', 'of', '或', 'または'],
  'Choose the music': ['Choisis la musique', 'Elige la música', 'Kies de muziek', '選擇音樂', '音楽をえらぶ'],
  'listen ·': ['écouter ·', 'escuchar ·', 'luisteren ·', '試聽 ·', '試聴 ·'], 'pick ·': ['choisir ·', 'elegir ·', 'kiezen ·', '選擇 ·', '決定 ·'],
  'close': ['fermer', 'cerrar', 'sluiten', '關閉', '閉じる'],
  // pause menu
  'Paused': ['Pause', 'Pausa', 'Gepauzeerd', '已暫停', 'ポーズ中'], 'Move on': ['Continuer', 'Continuar', 'Verder', '繼續', '続ける'],
  'Moves': ['Coups', 'Movimientos', 'Aanvallen', '招式', 'ワザ'],
  'All moves': ['Tous les coups', 'Todos los movimientos', 'Alle aanvallen', '所有招式', 'すべてのワザ'],
  'Quit to select': ['Retour à la sélection', 'Volver a la selección', 'Terug naar keuze', '返回選擇', 'キャラ選択へ戻る'],
  'move on ·': ['continuer ·', 'continuar ·', 'verder ·', '繼續 ·', '続ける ·'], 'moves ·': ['coups ·', 'movimientos ·', 'aanvallen ·', '招式 ·', 'ワザ ·'],
  'all moves': ['tous les coups', 'todos los movimientos', 'alle aanvallen', '所有招式', 'すべてのワザ'],
  'Fighter': ['Combattant', 'Luchador', 'Vechter', '角色', 'ファイター'], 'Secret fighter': ['Combattant secret', 'Luchador secreto', 'Geheime vechter', '隱藏角色', '隠しファイター'],
  'Defence & grabs': ['Défense et saisies', 'Defensa y agarres', 'Verdediging & grijpen', '防禦與抓取', '防御とつかみ'],
  // results
  '★ Game ★': ['★ Fin du match ★', '★ Fin del combate ★', '★ Einde ★', '★ 比賽結束 ★', '★ ゲームセット ★'],
  'Rematch': ['Revanche', 'Revancha', 'Revanche', '再戰', 'もう一回'],
  'Character select': ['Choix du combattant', 'Selección de luchador', 'Vechter kiezen', '角色選擇', 'キャラ選択'],
  'Main menu': ['Menu principal', 'Menú principal', 'Hoofdmenu', '主選單', 'メインメニュー']
};
const TR_RX = [ // sentences with a name in them
  [/^(.+) wins!$/, ['$1 gagne !', '¡$1 gana!', '$1 wint!', '$1 獲勝！', '$1 の勝ち！']],
  [/^(.+) is the winner!$/, ['$1 a gagné !', '¡$1 es el ganador!', '$1 is de winnaar!', '$1 是贏家！', '勝者は $1！']]
];
// English → [Korean, German, Arabic], appended to each TR entry
const TR2 = {
  'Welcome to MPC Smash': ['MPC Smash에 오신 것을 환영합니다', 'Willkommen bei MPC Smash', 'مرحبًا بك في MPC Smash'],
  'Do you have an account?': ['계정이 있나요?', 'Hast du ein Konto?', 'هل لديك حساب؟'],
  'Log in': ['로그인', 'Anmelden', 'تسجيل الدخول'],
  'Create an account': ['계정 만들기', 'Konto erstellen', 'إنشاء حساب'],
  'Ignore': ['건너뛰기', 'Überspringen', 'تخطي'],
  'An account keeps your unlocked fighters and names. Playing on another computer? Use a save code.': ['계정에는 해금한 파이터와 이름이 저장됩니다. 다른 컴퓨터에서 하나요? 저장 코드를 사용하세요.', 'Ein Konto speichert deine freigeschalteten Kämpfer und Namen. Spielst du auf einem anderen Computer? Nutze einen Speichercode.', 'يحفظ الحساب المقاتلين الذين فتحتهم وأسماءك. تلعب على حاسوب آخر؟ استخدم رمز الحفظ.'],
  'I have a save code': ['저장 코드가 있어요', 'Ich habe einen Speichercode', 'لدي رمز حفظ'],
  'Enter your save code': ['저장 코드를 입력하세요', 'Gib deinen Speichercode ein', 'أدخل رمز الحفظ'],
  'Get it on your other computer: title screen →': ['다른 컴퓨터에서 받기: 타이틀 화면 →', 'Hol ihn auf deinem anderen Computer: Titelbildschirm →', 'احصل عليه من حاسوبك الآخر: شاشة البداية ←'],
  'Save code': ['저장 코드', 'Speichercode', 'رمز الحفظ'],
  'Load my progress': ['내 진행 불러오기', 'Fortschritt laden', 'تحميل تقدمي'],
  'Name': ['이름', 'Name', 'الاسم'], 'Password': ['비밀번호', 'Passwort', 'كلمة المرور'],
  'Repeat password': ['비밀번호 확인', 'Passwort wiederholen', 'أعد كتابة كلمة المرور'],
  'Back': ['뒤로', 'Zurück', 'رجوع'],
  'Playing as': ['플레이어:', 'Spieler:', 'تلعب باسم'], 'Guest': ['게스트', 'Gast', 'ضيف'], 'Switch': ['변경', 'Wechseln', 'تبديل'],
  'Maastrichtse Penguin Club presents': ['Maastrichtse Penguin Club 제공', 'Der Maastrichtse Penguin Club präsentiert', 'يقدّم Maastrichtse Penguin Club'],
  'Brawl at Magisch Maastricht': ['Magisch Maastricht에서 대난투', 'Prügelei bei Magisch Maastricht', 'قتال في Magisch Maastricht'],
  '2 Players': ['2인 대전', '2 Spieler', 'لاعبان'], 'Vs Bot': ['봇과 대전', 'Gegen den Bot', 'ضد الروبوت'],
  'Player 1 plays with:': ['플레이어 1 조작:', 'Spieler 1 spielt mit:', 'اللاعب 1 يلعب بـ:'],
  'Keyboard': ['키보드', 'Tastatur', 'لوحة المفاتيح'], 'Controller': ['컨트롤러', 'Controller', 'وحدة تحكم'],
  'Player 1': ['플레이어 1', 'Spieler 1', 'اللاعب 1'], 'Player 2': ['플레이어 2', 'Spieler 2', 'اللاعب 2'],
  'Player 1 · Controller': ['플레이어 1 · 컨트롤러', 'Spieler 1 · Controller', 'اللاعب 1 · وحدة تحكم'],
  'Player 2 plays with:': ['플레이어 2 조작:', 'Spieler 2 spielt mit:', 'اللاعب 2 يلعب بـ:'],
  'Player 2 · Controller': ['플레이어 2 · 컨트롤러', 'Spieler 2 · Controller', 'اللاعب 2 · وحدة تحكم'],
  'Connect a second controller': ['두 번째 컨트롤러를 연결하세요', 'Schließe einen zweiten Controller an', 'وصّل وحدة تحكم ثانية'],
  '✓ Controller connected': ['✓ 컨트롤러 연결됨', '✓ Controller verbunden', '✓ وحدة التحكم متصلة'],
  'Connect the controller and press any button': ['컨트롤러를 연결하고 아무 버튼이나 누르세요', 'Schließe den Controller an und drücke eine Taste', 'وصّل وحدة التحكم واضغط أي زر'],
  'move ·': ['이동 ·', 'bewegen ·', 'تحرك ·'], 'jump ·': ['점프 ·', 'springen ·', 'قفز ·'],
  'drop / fast fall': ['내려가기 / 급강하', 'runter / schnell fallen', 'نزول / سقوط سريع'],
  'attack ·': ['공격 ·', 'Angriff ·', 'هجوم ·'],
  'neutral special · hold': ['일반 필살기 · 누르고 있기', 'neutrale Spezialattacke · halten', 'حركة خاصة محايدة · اضغط مطولًا'],
  'smash': ['스매시', 'Smash', 'سماش'], 'hold': ['누르고 있기', 'halten', 'اضغط مطولًا'],
  'shield (in air: air dodge) ·': ['실드 (공중: 공중 회피) ·', 'Schild (in der Luft: Ausweichen) ·', 'درع (في الهواء: مراوغة) ·'],
  'grab': ['잡기', 'Greifen', 'إمساك'], 'grab ·': ['잡기 ·', 'Greifen ·', 'إمساك ·'], 'pause': ['일시정지', 'Pause', 'إيقاف مؤقت'],
  '(or Num 1 / 2 / 3)': ['(또는 Num 1 / 2 / 3)', '(oder Num 1 / 2 / 3)', '(أو Num 1 / 2 / 3)'],
  'left stick / D-pad move ·': ['왼쪽 스틱 / 방향 버튼 이동 ·', 'linker Stick / Steuerkreuz bewegen ·', 'العصا اليسرى / الأسهم: تحرك ·'],
  'jump · stick down drop': ['점프 · 스틱 아래 내려가기', 'springen · Stick runter: runter', 'قفز · العصا للأسفل: نزول'],
  'neutral special (stick +': ['일반 필살기 (스틱 +', 'neutrale Spezialattacke (Stick +', 'حركة خاصة محايدة (العصا +'],
  'for side / up / down) · right stick smash': ['로 옆 / 위 / 아래) · 오른쪽 스틱 스매시', 'für Seite / oben / unten) · rechter Stick Smash', 'للجانب / الأعلى / الأسفل) · العصا اليمنى: سماش'],
  'Attack alone is a quick jab;': ['공격만 누르면 빠른 잽;', 'Nur Angriff ist ein schneller Stoß;', 'الهجوم وحده لكمة سريعة؛'],
  'left/right + attack': ['왼쪽/오른쪽 + 공격', 'links/rechts + Angriff', 'يسار/يمين + هجوم'],
  'is a lunging side attack.': ['은 돌진하는 옆 공격.', 'ist ein vorstoßender Seitenangriff.', 'هجوم جانبي مندفع.'],
  'Up + attack': ['위 + 공격', 'Oben + Angriff', 'أعلى + هجوم'], 'uppercuts,': ['은 어퍼컷,', 'ist ein Aufwärtshaken,', 'لكمة صاعدة،'],
  'down + attack': ['아래 + 공격', 'unten + Angriff', 'أسفل + هجوم'], 'in the air spikes.': ['은 공중에서 내려찍기.', 'schlägt in der Luft nach unten.', 'في الهواء يضرب للأسفل.'],
  'Hold smash': ['스매시를 누르고 있으면', 'Halte Smash', 'اضغط سماش مطولًا'],
  'to charge: the longer you hold, the harder it hits (add up or down to aim).': ['충전: 오래 누를수록 더 세게 맞습니다 (위나 아래로 조준).', 'zum Aufladen: je länger du hältst, desto härter trifft es (oben oder unten zum Zielen).', 'للشحن: كلما ضغطت أطول كانت الضربة أقوى (أضف أعلى أو أسفل للتصويب).'],
  'Up + special': ['위 + 필살기', 'Oben + Spezial', 'أعلى + خاصة'], 'is your recovery;': ['는 복귀기;', 'ist deine Rückkehr;', 'للعودة إلى المنصة؛'],
  'left/right + special': ['왼쪽/오른쪽 + 필살기', 'links/rechts + Spezial', 'يسار/يمين + خاصة'], 'and': ['와', 'und', 'و'],
  'down + special': ['아래 + 필살기', 'unten + Spezial', 'أسفل + خاصة'],
  'are two more moves for every fighter. Two secret fighters can be unlocked.': ['는 모든 파이터의 추가 기술 두 개입니다. 비밀 파이터를 해금할 수 있습니다.', 'sind zwei weitere Angriffe für jeden Kämpfer. Geheime Kämpfer können freigeschaltet werden.', 'حركتان إضافيتان لكل مقاتل. يمكن فتح مقاتلين سريين.'],
  'pauses.': ['일시정지.', 'pausiert.', 'إيقاف مؤقت.'],
  'Pick your': ['선택하세요:', 'Wähle deinen', 'اختر'], 'fighter': ['파이터', 'Kämpfer', 'مقاتلك'],
  'Stocks': ['스톡', 'Leben', 'الأرواح'], 'Bot level': ['봇 레벨', 'Bot-Stufe', 'مستوى الروبوت'],
  'Easy': ['쉬움', 'Leicht', 'سهل'], 'Medium': ['보통', 'Mittel', 'متوسط'], 'Hard': ['어려움', 'Schwer', 'صعب'],
  'Random': ['랜덤', 'Zufall', 'عشوائي'], 'FIGHT!': ['파이트!', 'KAMPF!', 'قتال!'],
  '✓ Ready!': ['✓ 준비 완료!', '✓ Bereit!', '✓ جاهز!'], '✓ Ready! (secret random pick)': ['✓ 준비 완료! (비밀 랜덤 선택)', '✓ Bereit! (geheime Zufallswahl)', '✓ جاهز! (اختيار عشوائي سري)'],
  'Power': ['파워', 'Kraft', 'القوة'], 'Speed': ['스피드', 'Tempo', 'السرعة'], 'Weight': ['무게', 'Gewicht', 'الوزن'],
  'Neutral special:': ['일반 필살기:', 'Neutrale Spezialattacke:', 'الحركة الخاصة المحايدة:'], 'Up special:': ['위 필살기:', 'Spezial oben:', 'الحركة الخاصة للأعلى:'],
  'Side special:': ['옆 필살기:', 'Spezial Seite:', 'الحركة الخاصة الجانبية:'], 'Down special:': ['아래 필살기:', 'Spezial unten:', 'الحركة الخاصة للأسفل:'],
  'Choose the': ['선택하세요:', 'Wähle die', 'اختر'], 'arena': ['스테이지', 'Arena', 'الساحة'],
  'Stage size:': ['스테이지 크기:', 'Arenagröße:', 'حجم الساحة:'], 'Small': ['작게', 'Klein', 'صغيرة'], 'Big': ['크게', 'Groß', 'كبيرة'],
  '♪ Music:': ['♪ 음악:', '♪ Musik:', '♪ الموسيقى:'], 'Stage theme': ['스테이지 테마', 'Arena-Thema', 'لحن الساحة'], 'No music': ['음악 없음', 'Keine Musik', 'بدون موسيقى'],
  'Change': ['변경', 'Ändern', 'تغيير'], 'Random stage': ['랜덤 스테이지', 'Zufällige Arena', 'ساحة عشوائية'],
  'browse ·': ['둘러보기 ·', 'blättern ·', 'تصفح ·'], 'fight ·': ['파이트 ·', 'kämpfen ·', 'قتال ·'], 'back ·': ['뒤로 ·', 'zurück ·', 'رجوع ·'],
  'music ·': ['음악 ·', 'Musik ·', 'موسيقى ·'], 'stage size': ['스테이지 크기', 'Arenagröße', 'حجم الساحة'], 'or': ['또는', 'oder', 'أو'],
  'Choose the music': ['음악 선택', 'Wähle die Musik', 'اختر الموسيقى'],
  'listen ·': ['듣기 ·', 'anhören ·', 'استماع ·'], 'pick ·': ['선택 ·', 'wählen ·', 'اختيار ·'], 'close': ['닫기', 'schließen', 'إغلاق'],
  'Paused': ['일시정지', 'Pausiert', 'متوقف مؤقتًا'], 'Move on': ['계속', 'Weiter', 'متابعة'], 'Moves': ['기술', 'Angriffe', 'الحركات'],
  'All moves': ['모든 기술', 'Alle Angriffe', 'كل الحركات'], 'Quit to select': ['선택 화면으로', 'Zur Auswahl', 'العودة إلى الاختيار'],
  'move on ·': ['계속 ·', 'weiter ·', 'متابعة ·'], 'moves ·': ['기술 ·', 'Angriffe ·', 'الحركات ·'], 'all moves': ['모든 기술', 'alle Angriffe', 'كل الحركات'],
  'Fighter': ['파이터', 'Kämpfer', 'المقاتل'], 'Secret fighter': ['비밀 파이터', 'Geheimer Kämpfer', 'مقاتل سري'],
  'Defence & grabs': ['방어 & 잡기', 'Abwehr & Griffe', 'الدفاع والإمساك'],
  '★ Game ★': ['★ 게임 세트 ★', '★ Spielende ★', '★ انتهت المباراة ★'], 'Rematch': ['재대결', 'Revanche', 'مباراة أخرى'],
  'Character select': ['캐릭터 선택', 'Kämpferauswahl', 'اختيار المقاتل'], 'Main menu': ['메인 메뉴', 'Hauptmenü', 'القائمة الرئيسية']
};
for (const k in TR2) if (TR[k]) TR[k].push(...TR2[k]);
TR_RX[0][1].push('$1 승리!', '$1 gewinnt!', '$1 يفوز!');
TR_RX[1][1].push('승자는 $1!', '$1 ist der Sieger!', '$1 هو الفائز!');
// English → [Swahili, Indonesian], appended after TR2
const TR3 = {
  'Welcome to MPC Smash': ['Karibu MPC Smash', 'Selamat datang di MPC Smash'],
  'Do you have an account?': ['Una akaunti?', 'Apakah kamu punya akun?'],
  'Log in': ['Ingia', 'Masuk'],
  'Create an account': ['Fungua akaunti', 'Buat akun'],
  'Ignore': ['Ruka', 'Lewati'],
  'An account keeps your unlocked fighters and names. Playing on another computer? Use a save code.': ['Akaunti inahifadhi wapiganaji uliowafungua na majina yako. Unacheza kwenye kompyuta nyingine? Tumia msimbo wa kuhifadhi.', 'Akun menyimpan petarung yang sudah terbuka dan namamu. Main di komputer lain? Pakai kode simpan.'],
  'I have a save code': ['Nina msimbo wa kuhifadhi', 'Saya punya kode simpan'],
  'Enter your save code': ['Weka msimbo wako wa kuhifadhi', 'Masukkan kode simpanmu'],
  'Get it on your other computer: title screen →': ['Upate kwenye kompyuta yako nyingine: skrini ya mwanzo →', 'Ambil di komputermu yang lain: layar judul →'],
  'Save code': ['Msimbo wa kuhifadhi', 'Kode simpan'],
  'Load my progress': ['Pakia maendeleo yangu', 'Muat progresku'],
  'Name': ['Jina', 'Nama'], 'Password': ['Nenosiri', 'Kata sandi'], 'Repeat password': ['Rudia nenosiri', 'Ulangi kata sandi'],
  'Back': ['Rudi', 'Kembali'],
  'Playing as': ['Unacheza kama', 'Bermain sebagai'], 'Guest': ['Mgeni', 'Tamu'], 'Switch': ['Badilisha', 'Ganti'],
  'Maastrichtse Penguin Club presents': ['Maastrichtse Penguin Club inawaletea', 'Maastrichtse Penguin Club mempersembahkan'],
  'Brawl at Magisch Maastricht': ['Pigano huko Magisch Maastricht', 'Tawuran di Magisch Maastricht'],
  '2 Players': ['Wachezaji 2', '2 Pemain'], 'Vs Bot': ['Dhidi ya roboti', 'Lawan bot'],
  'Player 1 plays with:': ['Mchezaji 1 anatumia:', 'Pemain 1 main dengan:'],
  'Player 2 plays with:': ['Mchezaji 2 anatumia:', 'Pemain 2 main dengan:'],
  'Keyboard': ['Kibodi', 'Keyboard'], 'Controller': ['Kidhibiti', 'Kontroler'],
  'Player 1': ['Mchezaji 1', 'Pemain 1'], 'Player 2': ['Mchezaji 2', 'Pemain 2'],
  'Player 1 · Controller': ['Mchezaji 1 · Kidhibiti', 'Pemain 1 · Kontroler'],
  'Player 2 · Controller': ['Mchezaji 2 · Kidhibiti', 'Pemain 2 · Kontroler'],
  '✓ Controller connected': ['✓ Kidhibiti kimeunganishwa', '✓ Kontroler terhubung'],
  'Connect the controller and press any button': ['Unganisha kidhibiti na ubonyeze kitufe chochote', 'Sambungkan kontroler dan tekan tombol apa saja'],
  'Connect a second controller': ['Unganisha kidhibiti cha pili', 'Sambungkan kontroler kedua'],
  'move ·': ['songa ·', 'gerak ·'], 'jump ·': ['ruka ·', 'lompat ·'],
  'drop / fast fall': ['shuka / anguka haraka', 'turun / jatuh cepat'],
  'attack ·': ['shambulio ·', 'serang ·'],
  'neutral special · hold': ['maalum ya kawaida · shikilia', 'spesial netral · tahan'],
  'smash': ['smash', 'smash'], 'hold': ['shikilia', 'tahan'],
  'shield (in air: air dodge) ·': ['ngao (hewani: kukwepa) ·', 'perisai (di udara: menghindar) ·'],
  'grab': ['kamata', 'tangkap'], 'grab ·': ['kamata ·', 'tangkap ·'], 'pause': ['simamisha', 'jeda'],
  '(or Num 1 / 2 / 3)': ['(au Num 1 / 2 / 3)', '(atau Num 1 / 2 / 3)'],
  'left stick / D-pad move ·': ['kijiti cha kushoto / D-pad songa ·', 'stik kiri / D-pad gerak ·'],
  'jump · stick down drop': ['ruka · kijiti chini shuka', 'lompat · stik ke bawah turun'],
  'neutral special (stick +': ['maalum ya kawaida (kijiti +', 'spesial netral (stik +'],
  'for side / up / down) · right stick smash': ['kwa upande / juu / chini) · kijiti cha kulia smash', 'untuk samping / atas / bawah) · stik kanan smash'],
  'Attack alone is a quick jab;': ['Shambulio peke yake ni ngumi ya haraka;', 'Serang saja adalah pukulan cepat;'],
  'left/right + attack': ['kushoto/kulia + shambulio', 'kiri/kanan + serang'],
  'is a lunging side attack.': ['ni shambulio la upande la kusonga mbele.', 'adalah serangan samping sambil menerjang.'],
  'Up + attack': ['Juu + shambulio', 'Atas + serang'], 'uppercuts,': ['ni ngumi ya juu,', 'adalah pukulan ke atas,'],
  'down + attack': ['chini + shambulio', 'bawah + serang'], 'in the air spikes.': ['hewani inapiga kuelekea chini.', 'di udara memukul ke bawah.'],
  'Hold smash': ['Shikilia smash', 'Tahan smash'],
  'to charge: the longer you hold, the harder it hits (add up or down to aim).': ['ili kujaza nguvu: ukishikilia muda mrefu, pigo linakuwa kali zaidi (ongeza juu au chini kulenga).', 'untuk mengisi: makin lama ditahan, makin keras pukulannya (tambah atas atau bawah untuk membidik).'],
  'Up + special': ['Juu + maalum', 'Atas + spesial'], 'is your recovery;': ['ni ya kurudi jukwaani;', 'untuk kembali ke panggung;'],
  'left/right + special': ['kushoto/kulia + maalum', 'kiri/kanan + spesial'], 'and': ['na', 'dan'],
  'down + special': ['chini + maalum', 'bawah + spesial'],
  'are two more moves for every fighter. Two secret fighters can be unlocked.': ['ni mbinu mbili zaidi kwa kila mpiganaji. Wapiganaji wa siri wanaweza kufunguliwa.', 'adalah dua jurus lagi untuk setiap petarung. Petarung rahasia bisa dibuka.'],
  'pauses.': ['inasimamisha.', 'menjeda.'],
  'Pick your': ['Chagua', 'Pilih'], 'fighter': ['mpiganaji wako', 'petarungmu'],
  'Stocks': ['Maisha', 'Nyawa'], 'Bot level': ['Kiwango cha roboti', 'Level bot'],
  'Easy': ['Rahisi', 'Mudah'], 'Medium': ['Wastani', 'Sedang'], 'Hard': ['Ngumu', 'Sulit'],
  'Random': ['Bahati nasibu', 'Acak'], 'FIGHT!': ['PIGANA!', 'BERTARUNG!'],
  '✓ Ready!': ['✓ Tayari!', '✓ Siap!'], '✓ Ready! (secret random pick)': ['✓ Tayari! (chaguo la siri)', '✓ Siap! (pilihan acak rahasia)'],
  'Power': ['Nguvu', 'Kekuatan'], 'Speed': ['Kasi', 'Kecepatan'], 'Weight': ['Uzito', 'Berat'],
  'Neutral special:': ['Maalum ya kawaida:', 'Spesial netral:'], 'Up special:': ['Maalum ya juu:', 'Spesial atas:'],
  'Side special:': ['Maalum ya upande:', 'Spesial samping:'], 'Down special:': ['Maalum ya chini:', 'Spesial bawah:'],
  'Choose the': ['Chagua', 'Pilih'], 'arena': ['uwanja', 'arena'],
  'Stage size:': ['Ukubwa wa uwanja:', 'Ukuran arena:'], 'Small': ['Mdogo', 'Kecil'], 'Big': ['Mkubwa', 'Besar'],
  '♪ Music:': ['♪ Muziki:', '♪ Musik:'], 'Stage theme': ['Wimbo wa uwanja', 'Tema arena'], 'No music': ['Bila muziki', 'Tanpa musik'],
  'Change': ['Badilisha', 'Ganti'], 'Random stage': ['Uwanja wa bahati nasibu', 'Arena acak'],
  'browse ·': ['vinjari ·', 'jelajahi ·'], 'fight ·': ['pigana ·', 'bertarung ·'], 'back ·': ['rudi ·', 'kembali ·'],
  'music ·': ['muziki ·', 'musik ·'], 'stage size': ['ukubwa wa uwanja', 'ukuran arena'], 'or': ['au', 'atau'],
  'Choose the music': ['Chagua muziki', 'Pilih musik'],
  'listen ·': ['sikiliza ·', 'dengarkan ·'], 'pick ·': ['chagua ·', 'pilih ·'], 'close': ['funga', 'tutup'],
  'Paused': ['Imesimamishwa', 'Dijeda'], 'Move on': ['Endelea', 'Lanjut'], 'Moves': ['Mbinu', 'Jurus'],
  'All moves': ['Mbinu zote', 'Semua jurus'], 'Quit to select': ['Rudi kuchagua', 'Kembali ke pilihan'],
  'move on ·': ['endelea ·', 'lanjut ·'], 'moves ·': ['mbinu ·', 'jurus ·'], 'all moves': ['mbinu zote', 'semua jurus'],
  'Fighter': ['Mpiganaji', 'Petarung'], 'Secret fighter': ['Mpiganaji wa siri', 'Petarung rahasia'],
  'Defence & grabs': ['Ulinzi na kukamata', 'Bertahan & tangkapan'],
  '★ Game ★': ['★ Mchezo umekwisha ★', '★ Permainan selesai ★'], 'Rematch': ['Pigana tena', 'Tanding ulang'],
  'Character select': ['Chagua mpiganaji', 'Pilih petarung'], 'Main menu': ['Menyu kuu', 'Menu utama']
};
for (const k in TR3) if (TR[k] && TR[k].length === 8) TR[k].push(...TR3[k]);
TR_RX[0][1].push('$1 ameshinda!', '$1 menang!');
TR_RX[1][1].push('$1 ndiye mshindi!', '$1 adalah pemenangnya!');
// English → [Portuguese, Russian, Turkish], appended after TR3
const TR4 = {
  'Welcome to MPC Smash': ['Bem-vindo ao MPC Smash', 'Добро пожаловать в MPC Smash', "MPC Smash'e hoş geldin"],
  'Do you have an account?': ['Você tem uma conta?', 'У тебя есть аккаунт?', 'Hesabın var mı?'],
  'Log in': ['Entrar', 'Войти', 'Giriş yap'],
  'Create an account': ['Criar uma conta', 'Создать аккаунт', 'Hesap oluştur'],
  'Ignore': ['Pular', 'Пропустить', 'Atla'],
  'An account keeps your unlocked fighters and names. Playing on another computer? Use a save code.': ['Uma conta guarda seus lutadores desbloqueados e seus nomes. Jogando em outro computador? Use um código de salvamento.', 'Аккаунт хранит открытых бойцов и твои имена. Играешь на другом компьютере? Используй код сохранения.', 'Hesap, açtığın dövüşçüleri ve isimlerini saklar. Başka bir bilgisayarda mı oynuyorsun? Kayıt kodu kullan.'],
  'I have a save code': ['Tenho um código de salvamento', 'У меня есть код сохранения', 'Kayıt kodum var'],
  'Enter your save code': ['Digite seu código de salvamento', 'Введи код сохранения', 'Kayıt kodunu gir'],
  'Get it on your other computer: title screen →': ['Pegue no seu outro computador: tela inicial →', 'Возьми его на другом компьютере: главный экран →', 'Diğer bilgisayarından al: başlangıç ekranı →'],
  'Save code': ['Código de salvamento', 'Код сохранения', 'Kayıt kodu'],
  'Load my progress': ['Carregar meu progresso', 'Загрузить прогресс', 'İlerlememi yükle'],
  'Name': ['Nome', 'Имя', 'İsim'], 'Password': ['Senha', 'Пароль', 'Şifre'], 'Repeat password': ['Repita a senha', 'Повтори пароль', 'Şifreyi tekrarla'],
  'Back': ['Voltar', 'Назад', 'Geri'],
  'Playing as': ['Jogando como', 'Игрок:', 'Oynayan:'], 'Guest': ['Convidado', 'Гость', 'Misafir'], 'Switch': ['Trocar', 'Сменить', 'Değiştir'],
  'Maastrichtse Penguin Club presents': ['O Maastrichtse Penguin Club apresenta', 'Maastrichtse Penguin Club представляет', 'Maastrichtse Penguin Club sunar'],
  'Brawl at Magisch Maastricht': ['Briga no Magisch Maastricht', 'Драка в Magisch Maastricht', "Magisch Maastricht'te kapışma"],
  '2 Players': ['2 jogadores', '2 игрока', '2 oyuncu'], 'Vs Bot': ['Contra o bot', 'Против бота', 'Bota karşı'],
  'Player 1 plays with:': ['O jogador 1 joga com:', 'Игрок 1 играет на:', 'Oyuncu 1 şununla oynar:'],
  'Player 2 plays with:': ['O jogador 2 joga com:', 'Игрок 2 играет на:', 'Oyuncu 2 şununla oynar:'],
  'Keyboard': ['Teclado', 'Клавиатура', 'Klavye'], 'Controller': ['Controle', 'Контроллер', 'Kumanda'],
  'Player 1': ['Jogador 1', 'Игрок 1', 'Oyuncu 1'], 'Player 2': ['Jogador 2', 'Игрок 2', 'Oyuncu 2'],
  'Player 1 · Controller': ['Jogador 1 · Controle', 'Игрок 1 · Контроллер', 'Oyuncu 1 · Kumanda'],
  'Player 2 · Controller': ['Jogador 2 · Controle', 'Игрок 2 · Контроллер', 'Oyuncu 2 · Kumanda'],
  '✓ Controller connected': ['✓ Controle conectado', '✓ Контроллер подключён', '✓ Kumanda bağlandı'],
  'Connect the controller and press any button': ['Conecte o controle e aperte qualquer botão', 'Подключи контроллер и нажми любую кнопку', 'Kumandayı bağla ve herhangi bir tuşa bas'],
  'Connect a second controller': ['Conecte um segundo controle', 'Подключи второй контроллер', 'İkinci bir kumanda bağla'],
  'move ·': ['mover ·', 'движение ·', 'hareket ·'], 'jump ·': ['pular ·', 'прыжок ·', 'zıpla ·'],
  'drop / fast fall': ['descer / queda rápida', 'спуститься / быстрое падение', 'in / hızlı düş'],
  'attack ·': ['ataque ·', 'атака ·', 'saldırı ·'],
  'neutral special · hold': ['especial neutro · segure', 'нейтральный спецприём · удерживай', 'nötr özel · basılı tut'],
  'smash': ['smash', 'смэш', 'smash'], 'hold': ['segure', 'удерживай', 'basılı tut'],
  'shield (in air: air dodge) ·': ['escudo (no ar: esquiva aérea) ·', 'щит (в воздухе: уклонение) ·', 'kalkan (havada: kaçış) ·'],
  'grab': ['agarrar', 'захват', 'tut'], 'grab ·': ['agarrar ·', 'захват ·', 'tut ·'], 'pause': ['pausa', 'пауза', 'duraklat'],
  '(or Num 1 / 2 / 3)': ['(ou Num 1 / 2 / 3)', '(или Num 1 / 2 / 3)', '(veya Num 1 / 2 / 3)'],
  'left stick / D-pad move ·': ['analógico esquerdo / direcional mover ·', 'левый стик / крестовина движение ·', 'sol çubuk / yön tuşları hareket ·'],
  'jump · stick down drop': ['pular · analógico para baixo descer', 'прыжок · стик вниз спуститься', 'zıpla · çubuk aşağı in'],
  'neutral special (stick +': ['especial neutro (analógico +', 'нейтральный спецприём (стик +', 'nötr özel (çubuk +'],
  'for side / up / down) · right stick smash': ['para lado / cima / baixo) · analógico direito smash', 'для вбок / вверх / вниз) · правый стик смэш', 'ile yan / yukarı / aşağı) · sağ çubuk smash'],
  'Attack alone is a quick jab;': ['Só ataque é um golpe rápido;', 'Просто атака — быстрый удар;', 'Sadece saldırı hızlı bir yumruktur;'],
  'left/right + attack': ['esquerda/direita + ataque', 'влево/вправо + атака', 'sol/sağ + saldırı'],
  'is a lunging side attack.': ['é um ataque lateral com investida.', '— боковая атака с выпадом.', 'ileri atılan bir yan saldırıdır.'],
  'Up + attack': ['Cima + ataque', 'Вверх + атака', 'Yukarı + saldırı'], 'uppercuts,': ['é um gancho para cima,', '— апперкот,', 'aparkat yapar,'],
  'down + attack': ['baixo + ataque', 'вниз + атака', 'aşağı + saldırı'], 'in the air spikes.': ['no ar golpeia para baixo.', 'в воздухе бьёт вниз.', 'havada aşağı vurur.'],
  'Hold smash': ['Segure smash', 'Удерживай смэш', "Smash'i basılı tut"],
  'to charge: the longer you hold, the harder it hits (add up or down to aim).': ['para carregar: quanto mais segura, mais forte bate (adicione cima ou baixo para mirar).', 'чтобы зарядить: чем дольше держишь, тем сильнее удар (добавь вверх или вниз, чтобы целиться).', 'şarj etmek için: ne kadar uzun tutarsan o kadar sert vurur (nişan için yukarı veya aşağı ekle).'],
  'Up + special': ['Cima + especial', 'Вверх + спецприём', 'Yukarı + özel'], 'is your recovery;': ['é sua recuperação;', '— возвращение на арену;', 'sahneye dönüşündür;'],
  'left/right + special': ['esquerda/direita + especial', 'влево/вправо + спецприём', 'sol/sağ + özel'], 'and': ['e', 'и', 've'],
  'down + special': ['baixo + especial', 'вниз + спецприём', 'aşağı + özel'],
  'are two more moves for every fighter. Two secret fighters can be unlocked.': ['são mais dois golpes para cada lutador. Lutadores secretos podem ser desbloqueados.', '— ещё два приёма у каждого бойца. Можно открыть секретных бойцов.', 'her dövüşçü için iki hareket daha. Gizli dövüşçüler açılabilir.'],
  'pauses.': ['pausa o jogo.', 'ставит на паузу.', 'oyunu duraklatır.'],
  'Pick your': ['Escolha seu', 'Выбери своего', 'Seç:'], 'fighter': ['lutador', 'бойца', 'dövüşçün'],
  'Stocks': ['Vidas', 'Жизни', 'Can'], 'Bot level': ['Nível do bot', 'Уровень бота', 'Bot seviyesi'],
  'Easy': ['Fácil', 'Легко', 'Kolay'], 'Medium': ['Médio', 'Средне', 'Orta'], 'Hard': ['Difícil', 'Сложно', 'Zor'],
  'Random': ['Aleatório', 'Случайно', 'Rastgele'], 'FIGHT!': ['LUTA!', 'В БОЙ!', 'DÖVÜŞ!'],
  '✓ Ready!': ['✓ Pronto!', '✓ Готов!', '✓ Hazır!'], '✓ Ready! (secret random pick)': ['✓ Pronto! (escolha aleatória secreta)', '✓ Готов! (секретный случайный выбор)', '✓ Hazır! (gizli rastgele seçim)'],
  'Power': ['Força', 'Сила', 'Güç'], 'Speed': ['Velocidade', 'Скорость', 'Hız'], 'Weight': ['Peso', 'Вес', 'Ağırlık'],
  'Neutral special:': ['Especial neutro:', 'Нейтральный спецприём:', 'Nötr özel:'], 'Up special:': ['Especial para cima:', 'Спецприём вверх:', 'Yukarı özel:'],
  'Side special:': ['Especial lateral:', 'Боковой спецприём:', 'Yan özel:'], 'Down special:': ['Especial para baixo:', 'Спецприём вниз:', 'Aşağı özel:'],
  'Choose the': ['Escolha a', 'Выбери', 'Seç:'], 'arena': ['arena', 'арену', 'arena'],
  'Stage size:': ['Tamanho da arena:', 'Размер арены:', 'Arena boyutu:'], 'Small': ['Pequena', 'Маленькая', 'Küçük'], 'Big': ['Grande', 'Большая', 'Büyük'],
  '♪ Music:': ['♪ Música:', '♪ Музыка:', '♪ Müzik:'], 'Stage theme': ['Tema da arena', 'Тема арены', 'Arena teması'], 'No music': ['Sem música', 'Без музыки', 'Müzik yok'],
  'Change': ['Mudar', 'Сменить', 'Değiştir'], 'Random stage': ['Arena aleatória', 'Случайная арена', 'Rastgele arena'],
  'browse ·': ['navegar ·', 'листать ·', 'gez ·'], 'fight ·': ['lutar ·', 'в бой ·', 'dövüş ·'], 'back ·': ['voltar ·', 'назад ·', 'geri ·'],
  'music ·': ['música ·', 'музыка ·', 'müzik ·'], 'stage size': ['tamanho da arena', 'размер арены', 'arena boyutu'], 'or': ['ou', 'или', 'veya'],
  'Choose the music': ['Escolha a música', 'Выбери музыку', 'Müziği seç'],
  'listen ·': ['ouvir ·', 'слушать ·', 'dinle ·'], 'pick ·': ['escolher ·', 'выбрать ·', 'seç ·'], 'close': ['fechar', 'закрыть', 'kapat'],
  'Paused': ['Pausado', 'Пауза', 'Duraklatıldı'], 'Move on': ['Continuar', 'Продолжить', 'Devam'], 'Moves': ['Golpes', 'Приёмы', 'Hareketler'],
  'All moves': ['Todos os golpes', 'Все приёмы', 'Tüm hareketler'], 'Quit to select': ['Voltar à seleção', 'К выбору бойца', 'Seçime dön'],
  'move on ·': ['continuar ·', 'продолжить ·', 'devam ·'], 'moves ·': ['golpes ·', 'приёмы ·', 'hareketler ·'], 'all moves': ['todos os golpes', 'все приёмы', 'tüm hareketler'],
  'Fighter': ['Lutador', 'Боец', 'Dövüşçü'], 'Secret fighter': ['Lutador secreto', 'Секретный боец', 'Gizli dövüşçü'],
  'Defence & grabs': ['Defesa e agarrões', 'Защита и захваты', 'Savunma ve tutuşlar'],
  '★ Game ★': ['★ Fim de jogo ★', '★ Конец игры ★', '★ Oyun bitti ★'], 'Rematch': ['Revanche', 'Реванш', 'Rövanş'],
  'Character select': ['Escolher lutador', 'Выбор бойца', 'Dövüşçü seçimi'], 'Main menu': ['Menu principal', 'Главное меню', 'Ana menü']
};
for (const k in TR4) if (TR[k] && TR[k].length === 10) TR[k].push(...TR4[k]);
TR_RX[0][1].push('$1 venceu!', '$1 побеждает!', '$1 kazandı!');
TR_RX[1][1].push('$1 é o vencedor!', '$1 — победитель!', 'Kazanan $1!');
// emote help text, all languages at once: [fr, es, nl, zh, ja, ko, de, ar, sw, id, pt, ru, tr]
Object.assign(TR, {
  'emotes': ['émotes', 'emotes', 'emotes', '表情', 'エモート', '이모트', 'Emotes', 'تعبيرات', 'vikaragosi', 'emote', 'emotes', 'эмоции', 'ifadeler'],
  'left stick move ·': ['stick gauche : bouger ·', 'stick izquierdo: mover ·', 'linkerstick bewegen ·', '左搖桿 移動 ·', '左スティック 移動 ·', '왼쪽 스틱 이동 ·', 'linker Stick bewegen ·', 'العصا اليسرى: تحرك ·', 'kijiti cha kushoto songa ·', 'stik kiri gerak ·', 'analógico esquerdo mover ·', 'левый стик движение ·', 'sol çubuk hareket ·'],
  // pause menu: restart
  'Restart match': ['Recommencer le match', 'Reiniciar partida', 'Wedstrijd opnieuw', '重新開始比賽', '試合をやり直す', '경기 다시 시작', 'Match neu starten', 'إعادة المباراة', 'Anza mechi upya', 'Ulangi pertandingan', 'Reiniciar partida', 'Начать заново', 'Maçı yeniden başlat'],
  'restart': ['recommencer', 'reiniciar', 'opnieuw', '重新開始', 'やり直す', '다시 시작', 'neu starten', 'إعادة', 'anza upya', 'ulangi', 'reiniciar', 'заново', 'yeniden başlat']
});
if (TR['all moves']) TR['all moves ·'] = TR['all moves'].map(s => s && s + ' ·'); // the pause hint now goes on after "all moves"
function trText(s) {
  if (LANG === 'en') return s;
  const k = LANG_ORDER.indexOf(LANG), m = s.match(/^(\s*)([\s\S]*?)(\s*)$/), t = m[2];
  if (!t || k < 0) return s;
  if (TR[t]) return TR[t][k] ? m[1] + TR[t][k] + m[3] : s;
  for (const [rx, out] of TR_RX) if (rx.test(t)) return m[1] + t.replace(rx, out[k]) + m[3];
  return s;
}
const TR_SKIP = new Set(['SCRIPT', 'STYLE', 'KBD', 'CANVAS', 'TEXTAREA', 'INPUT']);
function trNode(n) {
  if (n.__out !== undefined && n.nodeValue !== n.__out) n.__en = n.nodeValue; // the game changed this text itself
  if (n.__en === undefined) n.__en = n.nodeValue;
  const t = trText(n.__en); n.__out = t;
  if (n.nodeValue !== t) n.nodeValue = t;
}
const trOk = n => n.parentNode && !TR_SKIP.has(n.parentNode.nodeName) && !n.parentNode.closest('#langPick');
function translateAll(root = document.body) {
  if (root.nodeType === 3) { if (trOk(root)) trNode(root); return; }
  if (root.nodeType !== 1 || TR_SKIP.has(root.nodeName)) return;
  const w = document.createTreeWalker(root, NodeFilter.SHOW_TEXT, { acceptNode: n => trOk(n) ? NodeFilter.FILTER_ACCEPT : NodeFilter.FILTER_REJECT });
  for (let n; (n = w.nextNode());) trNode(n);
}
// only re-translate the parts of the page that changed (in English there is nothing to do)
let trQueued = false; const trPending = new Set();
new MutationObserver(list => {
  if (LANG === 'en') return;
  for (const m of list) trPending.add(m.target);
  if (trQueued) return; trQueued = true;
  requestAnimationFrame(() => { trQueued = false; const roots = [...trPending]; trPending.clear(); roots.forEach(r => { if (r.isConnected) translateAll(r); }); });
})
  .observe(document.body, { childList: true, subtree: true, characterData: true });

// ----- the picker itself: 🌐 English ▾ opens the list underneath -----
{
  const pick = document.createElement('div');
  pick.id = 'langPick';
  pick.innerHTML = '<button class="chip" id="langBtn">🌐 <span id="langCur"></span> <span id="langArrow">▾</span></button>'
    + '<div id="langList" class="sticker">' + Object.entries(LANGS).map(([k, v]) => `<button class="chip" data-l="${k}">${v}</button>`).join('') + '</div>';
  document.body.appendChild(pick);
  const css = document.createElement('style');
  css.textContent = `#langPick{position:absolute;top:12px;left:12px;z-index:50;display:none;flex-direction:column;align-items:flex-start;gap:6px}
body:has(#title.on) #langPick{display:flex}
#langList{display:none;flex-direction:column;gap:5px;padding:8px}
#langPick.open #langList{display:flex}
#langList .chip{text-align:left;width:100%}
#langPick .chip.sel{background:#e63946;color:#fff;border-color:#e63946}`;
  document.head.appendChild(css);
  const list = pick.querySelector('#langList'), arrow = pick.querySelector('#langArrow');
  const setOpen = o => { pick.classList.toggle('open', o); arrow.textContent = o ? '▴' : '▾'; };
  const render = () => {
    pick.querySelector('#langCur').textContent = LANGS[LANG];
    list.querySelectorAll('button').forEach(b => b.classList.toggle('sel', b.dataset.l === LANG));
  };
  pick.querySelector('#langBtn').onclick = e => { e.stopPropagation(); setOpen(!pick.classList.contains('open')); };
  list.querySelectorAll('button').forEach(b => b.onclick = e => {
    e.stopPropagation();
    LANG = b.dataset.l; localStorage.setItem('mpc_lang', LANG); document.documentElement.lang = LANG_HTML[LANG] || LANG;
    render(); setOpen(false); translateAll(); tone(660, 0.05, 'triangle', 0.04);
  });
  document.addEventListener('click', e => { if (!pick.contains(e.target)) setOpen(false); });
  document.documentElement.lang = LANG_HTML[LANG] || LANG; render(); translateAll();
}

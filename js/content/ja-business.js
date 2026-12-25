// js/content/ja-business.js — ビジネス日本語 Business Japanese pack (v8 wave 3, Tracks agent).
// What Japanese office workers actually say and write today: meetings, 報連相, phone calls (電話応対), visiting and
// receiving clients, email and Slack/Teams-style chat. Contents:
//   JA_BUSINESS_VOCAB  — VocabItem[] (CONTRACT.md "v4"), goal 'business', checked by tools/check-content.mjs
//   KEIGO_FORMS        — the three registers the drill trains
//   KEIGO_VERBS        — reference table: plain → 丁寧語 / 尊敬語 / 謙譲語
//   KEIGO_DRILL        — transform items (plain sentence + who you're talking to → the asked-for form)
//   EMAIL_PHRASES      — openings / closings / set lines for email, each with the lighter chat version where one exists
//   checkKeigo / normKeigo / keigoDeck / keigoSummary — pure drill logic (tests/tracks.test.mjs)
// Register notes: email to clients (社外) is the most formal; internal email is lighter (お疲れ様です instead of
// お世話になっております); chat (Slack / Teams / LINE WORKS) is lighter again — short lines, よろしくお願いします
// rather than いたします, reactions instead of "thank you" replies — but still です/ます with anyone senior.

const v = (id, word, reading, meaning, pos, topic, importance, example, extra = {}) => ({
  id: `ja.v.${id}`, lang: 'ja', word, reading, meaning, pos, goals: ['business'], topic, importance,
  example: { ja: example[0], en: example[1] },
  ...(extra.hear ? { hear: { ja: extra.hear[0], en: extra.hear[1] } } : {}),
  ...(extra.kanji ? { kanji: extra.kanji.map(([k, note]) => ({ k, note })) } : {}),
  ...(extra.jlpt ? { jlpt: extra.jlpt } : {}),
  ...(extra.stem ? { stem: extra.stem } : {}),
});

export const JA_BUSINESS_VOCAB = [
  // ═════════════ meetings 会議・打ち合わせ ═════════════
  v('gijiroku', '議事録', 'ぎじろく', 'meeting minutes', 'noun', 'meetings', 1,
    ['議事録は今日中に共有します。', 'I’ll share the minutes by the end of today.'], { kanji: [['議', 'discuss'], ['録', 'record']] }),
  v('gidai', '議題', 'ぎだい', 'agenda item, topic for discussion', 'noun', 'meetings', 2,
    ['今日の議題は三つです。', 'We have three items on today’s agenda.']),
  v('shinchoku', '進捗', 'しんちょく', 'progress (on a task or project)', 'noun', 'meetings', 1,
    ['新しいサイトの進捗はいかがですか。', 'How is the new website coming along?'], { hear: ['進捗、どんな感じ？', 'How’s it going? (a senior colleague, casual)'] }),
  v('kyouyuu', '共有', 'きょうゆう', 'sharing (information, files, a screen)', 'noun, する', 'meetings', 1,
    ['資料を共有しますね。', 'I’ll share the slides.'], { hear: ['画面を共有いたします。', 'I’ll share my screen. (online meeting, polite)'] }),
  v('kentou', '検討', 'けんとう', 'consideration, looking into it', 'noun, する', 'meetings', 1,
    ['社内で検討して、来週お返事します。', 'We’ll discuss it internally and get back to you next week.'], { hear: ['前向きに検討させていただきます。', 'We’ll give it positive consideration. (often a polite “probably not”)'] }),
  v('suriawase', 'すり合わせ', 'すりあわせ', 'aligning details or views', 'noun', 'meetings', 2,
    ['一度、スケジュールのすり合わせをしましょう。', 'Let’s get together and align on the schedule.']),
  v('tatakidai', 'たたき台', 'たたきだい', 'rough first draft (to discuss and improve)', 'noun', 'meetings', 2,
    ['まず、たたき台を作ってみます。', 'I’ll start by putting together a rough draft.']),
  v('mochikaeru', '持ち帰る', 'もちかえる', 'take (a question) back to consider before answering', 'verb', 'meetings', 1,
    ['その件は一度持ち帰って、社内で確認します。', 'Let me take that back and check internally.']),
  v('maedaoshi', '前倒し', 'まえだおし', 'bringing (a schedule) forward', 'noun, する', 'meetings', 2,
    ['締め切りが一週間前倒しになりました。', 'The deadline has been brought forward a week.']),
  v('risuke', 'リスケ', 'リスケ', 'reschedule (office slang)', 'noun, する', 'meetings', 2,
    ['すみません、明日の打ち合わせ、リスケさせてもらえますか。', 'Sorry, could we reschedule tomorrow’s meeting? (colleagues)']),
  v('chousei', '調整', 'ちょうせい', 'arranging, adjusting (schedules, details)', 'noun, する', 'meetings', 1,
    ['日程を調整して、またご連絡します。', 'I’ll sort out the dates and get back to you.'], { hear: ['日程のご調整をお願いできますでしょうか。', 'Could you arrange the schedule for us?'] }),
  v('nemawashi', '根回し', 'ねまわし', 'groundwork — getting people on board before a meeting', 'noun, する', 'meetings', 3,
    ['会議の前に部長に根回ししておこう。', 'Let’s talk the manager round before the meeting.']),
  v('ninshiki', '認識', 'にんしき', 'understanding (of the situation)', 'noun', 'meetings', 2,
    ['はい、その認識で合っています。', 'Yes, that understanding is correct.']),
  v('medo', '目処', 'めど', 'rough target (date or amount)', 'noun', 'meetings', 2,
    ['金曜日を目処に資料をお送りします。', 'I’ll aim to send the documents by Friday.']),

  // ═════════════ 報連相 reporting, informing, consulting ═════════════
  v('hourensou', '報連相', 'ほうれんそう', 'report, inform, consult — the basic office habit', 'noun', 'reporting', 1,
    ['新人のうちは報連相が一番大事だよ。', 'While you’re new, reporting and checking in is the most important thing.'], { kanji: [['報', 'report'], ['連', 'connect (連絡)'], ['相', 'consult (相談)']] }),
  v('keika', '経過', 'けいか', 'progress so far, how things have gone', 'noun', 'reporting', 2,
    ['途中経過を報告します。', 'Here’s an update on where things stand.']),
  v('shikyuu', '至急', 'しきゅう', 'urgently, as soon as possible', 'adverb', 'reporting', 1,
    ['至急確認してもらえますか。', 'Could you check this right away?']),
  v('tegaaku', '手が空く', 'てがあく', 'to be free (not busy with something)', 'verb (expression)', 'reporting', 1,
    ['手が空いたら、ちょっと見てもらえますか。', 'When you have a minute, could you take a look?'], { stem: '手が空' }),
  v('nochihodo', '後ほど', 'のちほど', 'later (polite)', 'adverb', 'reporting', 1,
    ['後ほどご連絡いたします。', 'I’ll get in touch later.']),
  v('sakihodo', '先ほど', 'さきほど', 'a little while ago (polite)', 'adverb', 'reporting', 1,
    ['先ほどお送りした資料ですが、一部修正があります。', 'About the documents I sent earlier — there’s a small correction.']),
  v('dandori', '段取り', 'だんどり', 'plan of steps, arrangements', 'noun', 'reporting', 2,
    ['明日の段取りを確認させてください。', 'Let me go over the plan for tomorrow.']),
  v('yuusen', '優先', 'ゆうせん', 'priority', 'noun, する', 'reporting', 1,
    ['こちらの案件を優先してください。', 'Please give this job priority.']),
  v('hikitsugu', '引き継ぐ', 'ひきつぐ', 'to take over / hand over (work)', 'verb', 'reporting', 1,
    ['来月から田中さんの仕事を引き継ぎます。', 'I’m taking over Tanaka’s work from next month.']),
  v('sakkyuu', '早急', 'さっきゅう', 'promptly, urgently (also read “sōkyū”)', 'な-adjective', 'reporting', 2,
    ['早急に対応いたします。', 'We’ll deal with it right away.']),
  v('ojikanyoroshii', 'お時間よろしいでしょうか', 'おじかんよろしいでしょうか', 'do you have a moment? (to a superior)', 'expression', 'reporting', 1,
    ['部長、今お時間よろしいでしょうか。', 'Excuse me, do you have a moment?']),
  v('ketsuronkara', '結論から', 'けつろんから', 'to give you the conclusion first', 'expression', 'reporting', 2,
    ['結論から申し上げますと、今月は間に合いません。', 'To give you the bottom line first: it won’t be ready this month.']),

  // ═════════════ 電話応対 phone calls ═════════════
  v('odenwakawarimashita', 'お電話代わりました', 'おでんわかわりました', '(on the phone) this is X — I’ve taken the call', 'expression', 'biz-phone', 1,
    ['お電話代わりました、山田です。', 'Hello, Yamada speaking. (taking over a call)'], { kanji: [['代', 'take the place of (not 変)']] }),
  v('moushitsutaeru', '申し伝える', 'もうしつたえる', 'to pass a message on (humble, to my colleague)', 'verb (humble)', 'biz-phone', 1,
    ['戻りましたら、山田に申し伝えます。', 'I’ll let Yamada know when he’s back.']),
  v('modori', '戻り', 'もどり', '(the time someone) gets back', 'noun', 'biz-phone', 1,
    ['山田は外出しておりまして、戻りは三時の予定です。', 'Yamada is out of the office and should be back at three.']),
  v('shitsureidesuga', '失礼ですが', 'しつれいですが', 'excuse me, but… (before asking a name etc.)', 'expression', 'biz-phone', 1,
    ['失礼ですが、お名前をもう一度伺ってもよろしいですか。', 'Sorry, could I take your name again?']),
  v('horyuu', '保留', 'ほりゅう', 'putting on hold; putting off', 'noun, する', 'biz-phone', 2,
    ['保留ボタンを押してから、担当者に代わってください。', 'Press hold, then put the person in charge on.']),
  v('gaisen', '外線', 'がいせん', 'outside line, external call', 'noun', 'biz-phone', 2,
    ['山田さん、三番に外線です。', 'Yamada, outside call for you on line three.']),
  v('yasumiwoitadaiteorimasu', '休みをいただいております', 'やすみをいただいております', '(my colleague) is off today (humble)', 'expression', 'biz-phone', 1,
    ['申し訳ございません、山田は本日休みをいただいております。', 'I’m sorry, Yamada is off today.']),
  v('honjitsu', '本日', 'ほんじつ', 'today (formal)', 'noun', 'biz-phone', 1,
    ['本日はお忙しいところ、ありがとうございます。', 'Thank you for making time today.']),

  // ═════════════ 訪問・来客 visiting and receiving clients ═════════════
  v('apo', 'アポ', 'アポ', 'appointment (with a client; casual office word)', 'noun', 'visits', 1,
    ['来週、新しいお客さんとのアポが入ってる。', 'I’ve got a meeting with a new client next week.']),
  v('uketsuke', '受付', 'うけつけ', 'reception (desk)', 'noun', 'visits', 1,
    ['受付で名前を伝えてください。', 'Give your name at reception.'], { hear: ['いらっしゃいませ。お約束はございますか。', 'Good afternoon. Do you have an appointment?'] }),
  v('ousetsushitsu', '応接室', 'おうせつしつ', 'reception room (for visitors)', 'noun', 'visits', 2,
    ['お客様を応接室にご案内してください。', 'Please show our guest to the reception room.']),
  v('houmon', '訪問', 'ほうもん', '(business) visit', 'noun, する', 'visits', 1,
    ['午後は取引先を訪問する予定です。', 'I’m visiting a client this afternoon.']),
  v('raikyaku', '来客', 'らいきゃく', 'visitor(s)', 'noun', 'visits', 2,
    ['二時から来客があるので、会議室を押さえておいて。', 'I have visitors at two, so book a meeting room, would you.']),
  v('temiyage', '手土産', 'てみやげ', 'small gift you bring on a visit', 'noun', 'visits', 2,
    ['初めての訪問なので、手土産を持っていきます。', 'It’s our first visit, so I’ll take a small gift.']),
  v('senpou', '先方', 'せんぽう', 'the other party (the client)', 'noun', 'visits', 1,
    ['先方から返事が来ました。', 'We’ve heard back from the client.']),
  v('heisha', '弊社', 'へいしゃ', 'our company (humble)', 'noun', 'visits', 1,
    ['弊社の新しいサービスをご紹介させてください。', 'Please allow me to introduce our new service.']),
  v('onsha', '御社', 'おんしゃ', 'your company (spoken)', 'noun', 'visits', 1,
    ['御社のご要望に合わせてご提案します。', 'We’ll make a proposal that fits your needs.']),
  v('kisha', '貴社', 'きしゃ', 'your company (written — emails, letters, CVs)', 'noun', 'visits', 2,
    ['貴社の求人を拝見し、応募いたしました。', '(written / formal — not for chat) I saw your job posting and have applied.']),
  v('torihikisaki', '取引先', 'とりひきさき', 'client, business partner', 'noun', 'visits', 1,
    ['今日は取引先との打ち合わせがあります。', 'I have a meeting with a client today.']),
  v('kamiza', '上座', 'かみざ', 'seat of honour (furthest from the door)', 'noun', 'visits', 3,
    ['お客様には上座に座っていただきます。', 'We seat the guests in the seat of honour.']),
  v('gosokurou', 'ご足労', 'ごそくろう', 'the trouble of coming (to see us)', 'noun (honorific)', 'visits', 2,
    ['本日はご足労いただき、ありがとうございます。', 'Thank you for coming all the way here today.']),

  // ═════════════ メール・チャット email and chat ═════════════
  v('gosashuu', 'ご査収', 'ごさしゅう', 'please check (and receive) the attached', 'noun (written)', 'biz-writing', 2,
    ['見積書を添付しましたので、ご査収ください。', '(written / formal — not for chat) Please find the quote attached.']),
  v('gokyouji', 'ご教示', 'ごきょうじ', 'please let me know / advise (written)', 'noun (written)', 'biz-writing', 2,
    ['ご都合のよい日時をご教示いただけますでしょうか。', '(written / formal — not for chat) Could you let me know what dates and times suit you?']),
  v('saiwaidesu', '幸いです', 'さいわいです', 'I’d be grateful if… (soft request)', 'expression', 'biz-writing', 1,
    ['金曜日までにお返事いただけますと幸いです。', 'I’d be grateful for a reply by Friday.']),
  v('sashitsukaenakereba', '差し支えなければ', 'さしつかえなければ', 'if it’s no trouble / if you don’t mind', 'expression', 'biz-writing', 1,
    ['差し支えなければ、お電話番号を教えていただけますか。', 'If you don’t mind, could I have your phone number?']),
  v('tensou', '転送', 'てんそう', 'forwarding (an email)', 'noun, する', 'biz-writing', 1,
    ['先方からのメールを転送しますね。', 'I’ll forward you the client’s email.']),
  v('sureddo', 'スレッド', 'スレッド', 'thread (in chat)', 'noun', 'biz-writing', 2,
    ['詳しくはスレッドで話しましょう。', 'Let’s go into the details in the thread.']),
  v('rimaindo', 'リマインド', 'リマインド', 'reminder (message)', 'noun, する', 'biz-writing', 2,
    ['明日締め切りの件、リマインドです！', 'Just a reminder about tomorrow’s deadline!']),
  v('tsuiki', '追記', 'ついき', 'added note, update (to a message)', 'noun, する', 'biz-writing', 2,
    ['一点追記です。会議室が変更になりました。', 'One more thing: the meeting room has changed.']),
  v('teisei', '訂正', 'ていせい', 'correction', 'noun, する', 'biz-writing', 2,
    ['先ほどのメールに誤りがありましたので、訂正いたします。', 'There was a mistake in my last email, so here’s a correction.']),
  v('saisou', '再送', 'さいそう', 'resending', 'noun, する', 'biz-writing', 2,
    ['添付ファイルが抜けていたので、再送いたします。', 'I left out the attachment, so I’m resending it.']),
  v('gobusatashiteorimasu', 'ご無沙汰しております', 'ごぶさたしております', 'it’s been a long time (polite)', 'expression', 'biz-writing', 1,
    ['ご無沙汰しております。〇〇社の田中です。', 'It’s been a while. This is Tanaka from 〇〇.']),
  v('hikitsuzuki', '引き続き', 'ひきつづき', 'going forward, continuing', 'adverb', 'biz-writing', 1,
    ['引き続きよろしくお願いいたします。', 'Thank you for your continued support.']),
  v('mitsumori', '見積もり', 'みつもり', 'quote, estimate', 'noun', 'biz-writing', 1,
    ['来週までに見積もりをお送りします。', 'I’ll send you a quote by next week.']),
  v('seikyuusho', '請求書', 'せいきゅうしょ', 'invoice', 'noun', 'biz-writing', 2,
    ['今月分の請求書をお送りいたします。', 'Here is this month’s invoice.']),
  v('nouki', '納期', 'のうき', 'delivery date, deadline (for a job)', 'noun', 'biz-writing', 2,
    ['納期を一週間延ばしていただくことは可能でしょうか。', 'Would it be possible to push the delivery date back a week?']),
  v('anken', '案件', 'あんけん', 'matter, project, deal', 'noun', 'biz-writing', 1,
    ['新しい案件の担当になりました。', 'I’ve been put in charge of a new project.']),
  v('fubi', '不備', 'ふび', 'error or omission (in documents)', 'noun', 'biz-writing', 2,
    ['書類に不備があったので、修正して再提出します。', 'There was a mistake in the documents, so I’ll fix them and resubmit.']),

  // ═════════════ 敬語 verbs ═════════════
  v('irassharu', 'いらっしゃる', 'いらっしゃる', '(respectful) be / come / go', 'verb (respectful)', 'keigo-verbs', 1,
    ['部長は会議室にいらっしゃいます。', 'The manager is in the meeting room.']),
  v('ossharu', 'おっしゃる', 'おっしゃる', '(respectful) say', 'verb (respectful)', 'keigo-verbs', 1,
    ['おっしゃるとおりです。', 'You’re absolutely right.']),
  v('goranninaru', 'ご覧になる', 'ごらんになる', '(respectful) look at, see', 'verb (respectful)', 'keigo-verbs', 1,
    ['資料はもうご覧になりましたか。', 'Have you had a chance to look at the documents?']),
  v('nasaru', 'なさる', 'なさる', '(respectful) do', 'verb (respectful)', 'keigo-verbs', 1,
    ['お飲み物はどうなさいますか。', 'What would you like to drink?']),
  v('mairu', '参る', 'まいる', '(humble) go / come', 'verb (humble)', 'keigo-verbs', 1,
    ['これからそちらに参ります。', 'I’m on my way to you now.']),
  v('zonjiru', '存じる', 'ぞんじる', '(humble) know; think', 'verb (humble)', 'keigo-verbs', 2,
    ['その件は存じております。', 'Yes, I’m aware of that matter.']),
  v('moushiageru', '申し上げる', 'もうしあげる', '(humble) say (to you)', 'verb (humble)', 'keigo-verbs', 2,
    ['ご迷惑をおかけしましたことを、お詫び申し上げます。', '(written / formal — not for chat) We sincerely apologise for the trouble caused.']),
  v('omenikakaru', 'お目にかかる', 'おめにかかる', '(humble) meet', 'verb (humble)', 'keigo-verbs', 2,
    ['お目にかかれて光栄です。', 'It’s an honour to meet you.']),
];

// ═════════════════════════════ keigo drill ═════════════════════════════
export const KEIGO_FORMS = {
  teineigo: { ja: '丁寧語', en: 'Polite (です / ます)', desc: 'Plain → です/ます. For colleagues, seniors you’re not close to, anyone you don’t know.' },
  sonkeigo: { ja: '尊敬語', en: 'Respectful', desc: 'Raises the OTHER person: their actions (a client, your boss, a customer).' },
  kenjougo: { ja: '謙譲語', en: 'Humble', desc: 'Lowers YOU and your side: your own actions toward the other person — and your colleagues’ actions when talking to outsiders.' },
};

/** Reference table (the drill's "cheat sheet"). */
export const KEIGO_VERBS = [
  { plain: '行く', teineigo: '行きます', sonkeigo: 'いらっしゃる', kenjougo: '伺う・参る' },
  { plain: '来る', teineigo: '来ます', sonkeigo: 'いらっしゃる・お越しになる', kenjougo: '参る' },
  { plain: 'いる', teineigo: 'います', sonkeigo: 'いらっしゃる', kenjougo: 'おる' },
  { plain: '言う', teineigo: '言います', sonkeigo: 'おっしゃる', kenjougo: '申す・申し上げる' },
  { plain: '見る', teineigo: '見ます', sonkeigo: 'ご覧になる', kenjougo: '拝見する' },
  { plain: '食べる・飲む', teineigo: '食べます・飲みます', sonkeigo: '召し上がる', kenjougo: 'いただく' },
  { plain: 'する', teineigo: 'します', sonkeigo: 'なさる', kenjougo: 'いたす' },
  { plain: '知っている', teineigo: '知っています', sonkeigo: 'ご存じだ', kenjougo: '存じている・存じ上げている' },
  { plain: '会う', teineigo: '会います', sonkeigo: 'お会いになる', kenjougo: 'お目にかかる' },
  { plain: '聞く（尋ねる）', teineigo: '聞きます', sonkeigo: 'お聞きになる', kenjougo: '伺う・お聞きする' },
  { plain: 'もらう', teineigo: 'もらいます', sonkeigo: 'お受け取りになる', kenjougo: 'いただく・頂戴する' },
  { plain: 'わかる', teineigo: 'わかります', sonkeigo: 'おわかりになる', kenjougo: '承知する・かしこまる' },
  { plain: '待つ', teineigo: '待ちます', sonkeigo: 'お待ちになる', kenjougo: 'お待ちする' },
  { plain: '送る', teineigo: '送ります', sonkeigo: 'お送りになる', kenjougo: 'お送りする' },
];

const K = (id, form, context, plain, en, accept, extra = {}) => ({ id, form, context, plain, en, accept, acceptRe: extra.acceptRe || [], wrongIf: extra.wrongIf || [], why: extra.why || '', chat: extra.chat || '' });
// wrongIf: [{ re, note }] — typical mistakes (checked before "close"), e.g. using 謙譲語 for the other person.
const SON_ON_SELF = { re: '(いらっしゃ|おっしゃ|ご覧にな|召し上が|なさい|お越しにな|お[一-龯ぁ-ん]+にな)', note: 'That’s 尊敬語 — it raises the person doing it. For your own (or your company’s) actions use 謙譲語.' };
const KEN_ON_OTHER = { re: '(伺|参り|参る|拝見|申し|いたし|おり|お[一-龯ぁ-ん]+し(ます|ました)|(?<!ご)存じ|いただき|頂戴)', note: 'That’s 謙譲語 — it lowers the person doing it. For the other person’s actions use 尊敬語.' };

export const KEIGO_DRILL = [
  // ── 丁寧語: just です / ます ──
  K('t-isogashii', 'teineigo', 'To a senior colleague you don’t know well', '今日はちょっと忙しい。', 'I’m a bit busy today.',
    ['今日はちょっと忙しいです', '今日は少し忙しいです'], { why: 'い-adjective + です.' }),
  K('t-yasumu', 'teineigo', 'Telling a colleague about tomorrow', '明日は休む。', 'I’m off tomorrow.',
    ['明日は休みます', '明日は休みです', '明日はお休みします', '明日は休みをいただきます', '明日はお休みをいただきます'], { why: 'Verb → ます. 休みをいただきます is the humble version people often use at work.' }),
  K('t-mita', 'teineigo', 'Asking a colleague you’re not close to', 'これ、もう見た？', 'Have you seen this yet?',
    ['これもう見ましたか', 'もうこれ見ましたか', 'これはもう見ましたか'], { why: '見た → 見ましたか.', chat: 'Slack: これ、もう見ました？ is fine with peers.' }),
  K('t-kaigi', 'teineigo', 'Reminding the team (spoken)', '会議は三時からだ。', 'The meeting is from three.',
    ['会議は三時からです'], { why: 'だ → です.' }),
  K('t-okuru', 'teineigo', 'Replying to a colleague', 'その資料、あとで送る。', 'I’ll send that document later.',
    ['その資料あとで送ります', 'その資料は後で送ります', 'その資料後で送ります', 'その資料はあとで送ります', 'その資料あとでお送りします', 'その資料は後でお送りします', 'その資料後でお送りします', 'その資料はあとでお送りします'], { why: 'Verb → ます.' }),
  K('t-wakatta', 'teineigo', 'A colleague asks you to do something', 'わかった。', 'Got it.',
    ['わかりました', '承知しました', '了解です', '了解しました'], { why: 'わかった → わかりました. With clients or your boss, 承知しました / かしこまりました is safer.', chat: 'Slack with peers: 了解です！ is common; with seniors use 承知しました.' }),

  // ── 尊敬語: raise the other person ──
  K('s-kuru', 'sonkeigo', 'To your manager (部長)', '明日、会社に来る？', 'Will you be in the office tomorrow?',
    ['明日会社にいらっしゃいますか', '明日は会社にいらっしゃいますか', '明日会社に来られますか', '明日は会社に来られますか', '明日は出社されますか', '明日出社されますか'],
    { wrongIf: [KEN_ON_OTHER], why: '来る → いらっしゃる (or 来られる). Your manager is the one coming, so raise them.' }),
  K('s-iu', 'sonkeigo', 'On the phone to a client — you didn’t catch it', '今、何て言った？', 'What did you just say?',
    ['今何とおっしゃいましたか', '今なんとおっしゃいましたか', '今何ておっしゃいましたか'], {
      acceptRe: ['^(すみません|申し訳ございません(が)?|恐れ入りますが|恐れ入ります)?(もう一度|もういちど)(おっしゃっていただけますか|おっしゃっていただけますでしょうか|おっしゃっていただけませんか|お願いできますか|お願いできますでしょうか|お願いいたします|お願いします)$'],
      wrongIf: [KEN_ON_OTHER], why: '言う → おっしゃる. In real calls people usually say 恐れ入りますが、もう一度おっしゃっていただけますか — also accepted.' }),
  K('s-miru', 'sonkeigo', 'Emailing a client about the documents you sent', '資料、見た？', 'Have you looked at the documents?',
    ['資料はご覧になりましたか', '資料をご覧になりましたか', '資料はもうご覧になりましたか', 'もう資料をご覧になりましたか', '資料はご覧いただけましたか', '資料をご覧いただけましたか'],
    { wrongIf: [KEN_ON_OTHER], why: '見る → ご覧になる. 拝見する is humble — only for YOUR looking.' }),
  K('s-taberu', 'sonkeigo', 'To your company’s president at lunchtime', 'お昼、もう食べた？', 'Have you had lunch yet?',
    ['お昼はもう召し上がりましたか', 'もうお昼は召し上がりましたか', 'お昼もう召し上がりましたか', 'お昼ご飯はもう召し上がりましたか'],
    { wrongIf: [KEN_ON_OTHER], why: '食べる → 召し上がる. いただく is humble (your own eating).' }),
  K('s-iru', 'sonkeigo', 'Calling a client company — asking for their Mr Tanaka', '田中さん、いる？', 'Is Mr Tanaka there?',
    ['田中様はいらっしゃいますか', '田中さんはいらっしゃいますか', '田中様いらっしゃいますか', '田中さんいらっしゃいますか'],
    { acceptRe: ['^(恐れ入りますが|恐れ入ります|すみません|お世話になっております)?(営業部の)?田中(様|さん)は?(いらっしゃいますでしょうか|いらっしゃいますか)$'],
      wrongIf: [{ re: 'おります|おりますか', note: 'おる is humble — only for your own side. For the client’s Tanaka: いらっしゃいますか.' }, KEN_ON_OTHER], why: 'いる → いらっしゃる. Outsiders get 様 (or さん) and 尊敬語.' }),
  K('s-shitteru', 'sonkeigo', 'Asking a client', 'この件、知ってる？', 'Do you know about this matter?',
    ['この件はご存じですか', 'この件ご存じですか', 'この件をご存じですか', 'この件はご存じでしょうか', 'この件についてはご存じですか'],
    { wrongIf: [KEN_ON_OTHER], why: '知っている → ご存じだ. 存じている is humble.' }),
  K('s-dousuru', 'sonkeigo', 'Asking a visitor what they’d like (drink, plan)', 'どうする？', 'What would you like to do?',
    ['どうなさいますか', 'いかがなさいますか'], { wrongIf: [{ re: 'いたしますか', note: 'いたす is humble. For the guest’s choice: どうなさいますか / いかがなさいますか.' }], why: 'する → なさる.' }),
  K('s-matte', 'sonkeigo', 'Putting a client on hold', 'ちょっと待って。', 'Hang on a moment.',
    ['少々お待ちください', '少々お待ちくださいませ', '少々お待ちいただけますか', '少々お待ちいただけますでしょうか', '少しお待ちください'],
    { why: 'お + stem + ください raises the person waiting. 少々 is the business word for “a moment”.' }),
  K('s-tsukau', 'sonkeigo', 'Offering a pen to a visitor filling in a form', 'このペン、使う？', 'Would you like to use this pen?',
    ['このペンをお使いになりますか', 'このペンお使いになりますか', 'こちらのペンをお使いになりますか', 'こちらのペンをお使いください', 'よろしければこちらのペンをお使いください', 'よろしければこのペンをお使いください'],
    { wrongIf: [{ re: 'お使いします|お使いしますか', note: 'お〜する is humble (your action). The visitor is using it: お使いになりますか / お使いください.' }], why: '使う → お使いになる. Offering, people often just say よろしければこちらをお使いください.' }),
  K('s-buchou-itta', 'sonkeigo', 'Telling a colleague what your manager said', '部長がそう言ってた。', 'The manager said so.',
    ['部長がそうおっしゃっていました', '部長がそうおっしゃってました', '部長はそうおっしゃっていました'],
    { wrongIf: [KEN_ON_OTHER], why: 'Inside the company, your manager’s actions get 尊敬語: おっしゃる.' }),

  // ── 謙譲語: lower yourself / your side ──
  K('k-iku', 'kenjougo', 'To a client — you’re visiting their office tomorrow', '明日、そっちに行く。', 'I’ll come to your office tomorrow.',
    ['明日そちらに伺います', '明日そちらに参ります', '明日そちらにお伺いします', '明日そちらにお伺いいたします', '明日御社に伺います', '明日御社にお伺いします', '明日そちらへ伺います', '明日そちらへ参ります'],
    { wrongIf: [SON_ON_SELF], why: '行く → 伺う (visiting them) or 参る. そっち → そちら. お伺いします is technically doubled but widely used and accepted.' }),
  K('k-namae', 'kenjougo', 'Introducing yourself on the phone to a client', '山田です。', 'This is Yamada.',
    ['山田と申します'], { acceptRe: ['^(株式会社)?[^と]{0,12}の山田と申します$', '^山田と申します$'],
      wrongIf: [{ re: 'おっしゃ', note: 'おっしゃる is 尊敬語. For your own name: 〜と申します.' }], why: '言う → 申す: 山田と申します. Repeat callers usually just say 〇〇社の山田です.' }),
  K('k-mita', 'kenjougo', 'Emailing a client about the documents THEY sent', '資料を見ました。', 'I’ve looked at the documents.',
    ['資料を拝見しました', '資料を拝見いたしました'], { wrongIf: [SON_ON_SELF], why: '見る → 拝見する (your looking). ご覧になる is for THEIR looking.' }),
  K('k-denwa', 'kenjougo', 'To a client — you’ll call them back', 'あとで電話する。', 'I’ll call you later.',
    ['後ほどお電話いたします', '後ほどお電話します', 'のちほどお電話いたします', 'のちほどお電話します', '後ほどこちらからお電話いたします', '後ほど折り返しお電話いたします', '後ほど折り返しお電話します', '後ほど折り返しご連絡いたします', '後ほどご連絡いたします'],
    { wrongIf: [SON_ON_SELF], why: 'お + noun + する/いたす for your action; あとで → 後ほど in business.' }),
  K('k-fuzai', 'kenjougo', 'A client calls for your manager Sato, who is away from their desk', '佐藤は今いない。', 'Sato isn’t here right now.',
    ['佐藤はただいま席を外しております', '佐藤は今席を外しております', '佐藤はただいま外出しております', '佐藤はただいま不在にしております', '申し訳ございません佐藤はただいま席を外しております', 'あいにく佐藤はただいま席を外しております', '申し訳ございませんあいにく佐藤はただいま席を外しております'],
    { acceptRe: ['^(申し訳ございません(が)?)?(あいにく)?(部長の)?佐藤は(ただいま|今)?(席を外しております|外出しております|不在にしております)$'], wrongIf: [{ re: '佐藤(さん|部長)', note: 'To outsiders, your own colleagues — even your boss — lose さん and titles: 佐藤は….' }, SON_ON_SELF],
      why: 'いる → おる for your own side, and no さん: 佐藤はただいま席を外しております.' }),
  K('k-shitteru', 'kenjougo', 'A client mentions a project you know about', 'その件は知ってる。', 'I know about that.',
    ['その件は存じております', 'その件については存じております', 'その件は承知しております', 'その件については承知しております'],
    { wrongIf: [SON_ON_SELF], why: '知っている → 存じている (存じております). 承知しております is also natural.' }),
  K('k-wakarimashita', 'kenjougo', 'A client asks you to change the date', 'わかりました。', 'Understood.',
    ['承知いたしました', 'かしこまりました', '承知しました'],
    { wrongIf: [{ re: '了解', note: '了解しました is avoided with clients and superiors in many offices — use 承知いたしました / かしこまりました.' }], why: 'With clients: 承知いたしました / かしこまりました.', chat: 'Internal Slack: 承知しました！ to seniors, 了解です！ to peers.' }),
  K('k-moratta', 'kenjougo', 'Thanking a client for their email', 'メール、もらった。', 'I got your email.',
    ['メールをいただきました', 'メールを拝受しました', 'メールを頂戴しました', 'ご連絡いただきありがとうございます', 'ご連絡ありがとうございます', 'メールいただきありがとうございます'],
    { wrongIf: [SON_ON_SELF], why: 'もらう → いただく. In practice people usually open with ご連絡いただきありがとうございます.' }),
  K('k-kikitai', 'kenjougo', 'To your manager', 'ちょっと聞きたいことがある。', 'I have something I’d like to ask.',
    ['少しお伺いしたいことがあるのですが、今お時間よろしいでしょうか。'], { acceptRe: ['^(部長)?(少し|ちょっと|一点)?(お伺いしたい|伺いたい|お聞きしたい|ご相談したい|ご確認したい)ことがある(の|ん)ですが(今)?(お時間)?(よろしいでしょうか|よろしいですか)?$', '^(部長)?(少し|少々|ちょっと|一点)?(お伺いしたい|伺いたい|お聞きしたい|ご相談したい)ことがございまして(今)?(お時間)?(よろしいでしょうか|よろしいですか)?$'],
      wrongIf: [SON_ON_SELF], why: '聞く → 伺う / お聞きする. Add お時間よろしいでしょうか to sound natural.' }),
  K('k-okuru', 'kenjougo', 'To a client', 'この資料、送るね。', 'I’ll send you these documents.',
    ['こちらの資料をお送りいたします。'], { acceptRe: ['^(こちらの|この)資料を(お送りします|お送りいたします|送付いたします|送らせていただきます)$'],
      wrongIf: [{ re: 'お送りになり', note: 'お〜になる is 尊敬語 — for the client’s actions. For yours: お送りします / お送りいたします.' }], why: '送る → お送りする / お送りいたします. この → こちらの.' }),
  K('k-au', 'kenjougo', 'Meeting a client’s executive for the first time', '会えてうれしい。', 'Nice to meet you.',
    ['お目にかかれて光栄です。'], { acceptRe: ['^(お目にかかれて|お会いできて)(光栄です|うれしいです|嬉しいです|大変うれしいです|大変光栄です)$'],
      wrongIf: [{ re: 'お会いになれて', note: 'お会いになる is 尊敬語. For your meeting them: お目にかかれて / お会いできて.' }], why: '会う → お目にかかる (or お会いする).' }),
];

/** Normalise an answer for the keigo drill: NFKC, no spaces / punctuation / quotes, katakana kept. */
export function normKeigo(s) {
  return String(s ?? '').normalize('NFKC').replace(/[\s　。、．，,.!?！？「」『』（）()…・~〜～"'“”]/g, '');
}

const POLITE_END = /(です|ます|ました|ません|でしょうか|ください|ございます|か)$/;

/**
 * Pure: grade one keigo answer. -> { verdict:'right'|'close'|'wrong'|'empty', note, model }
 * right = an accepted answer (or acceptRe match); wrong-with-note = a known trap (wrongIf); close = polite (ます/です)
 * but not the asked-for form; wrong otherwise.
 */
export function checkKeigo(item, answer) {
  const model = item?.accept?.[0] || modelFromRe(item) || '';
  const a = normKeigo(answer);
  if (!a) return { verdict: 'empty', note: 'Type or say your answer first.', model };
  if ((item.accept || []).some((x) => normKeigo(x) === a)) return { verdict: 'right', note: item.why || '', model };
  for (const src of item.acceptRe || []) { try { if (new RegExp(src, 'u').test(a)) return { verdict: 'right', note: item.why || '', model }; } catch { /* bad pattern: ignore */ } }
  for (const t of item.wrongIf || []) { try { if (new RegExp(t.re, 'u').test(a)) return { verdict: 'wrong', note: t.note, model }; } catch { /* */ } }
  if (item.form !== 'teineigo' && POLITE_END.test(a)) {
    return { verdict: 'close', note: `Polite (丁寧語), but this one asks for ${KEIGO_FORMS[item.form]?.ja || 'keigo'} — ${KEIGO_FORMS[item.form]?.desc || ''}`.trim(), model };
  }
  return { verdict: 'wrong', note: item.why || '', model };
}

function modelFromRe(item) {
  // a readable model answer for regex-only items (first alternative of each group, optional groups dropped)
  const src = item?.acceptRe?.[0];
  if (!src) return '';
  return src.replace(/^\^|\$$/g, '').replace(/\([^()]*\)\?/g, '').replace(/\(([^()|]*)(\|[^()]*)?\)/g, '$1').replace(/[\\[\]{}?*+^$]/g, '');
}
/** Example answer to show after an attempt. */
export function keigoModel(item) { return item?.accept?.[0] || modelFromRe(item); }

// tiny deterministic PRNG so a "round" is stable for a given seed
function rng(seed) { let s = (Number(seed) >>> 0) || 1; return () => { s ^= s << 13; s >>>= 0; s ^= s >> 17; s ^= s << 5; s >>>= 0; return s / 4294967296; }; }

/**
 * Pure: pick the next round of drill items. history = { [itemId]: { right:number, wrong:number, last:number } }.
 * Order: items answered wrong (most recent first) → never seen → the rest, shuffled by seed. forms filter optional.
 */
export function keigoDeck(items = KEIGO_DRILL, { forms = null, n = 8, seed = 1, history = {} } = {}) {
  const pool = items.filter((it) => !forms || !forms.length || forms.includes(it.form));
  const r = rng(seed);
  const shuffled = pool.map((it) => ({ it, k: r() })).sort((a, b) => a.k - b.k).map((x) => x.it);
  const h = (id) => history?.[id] || null;
  const weak = shuffled.filter((it) => h(it.id) && h(it.id).wrong > h(it.id).right).sort((a, b) => (h(b.id).last || 0) - (h(a.id).last || 0));
  const fresh = shuffled.filter((it) => !h(it.id));
  const rest = shuffled.filter((it) => h(it.id) && !(h(it.id).wrong > h(it.id).right));
  return [...weak, ...fresh, ...rest].slice(0, Math.max(1, n));
}

/** Pure: fold a result into the history map (returns a new object). */
export function recordKeigo(history = {}, itemId, verdict, now = Date.now()) {
  const cur = history[itemId] || { right: 0, wrong: 0, last: 0 };
  const next = { ...cur, last: now };
  if (verdict === 'right') next.right++; else if (verdict === 'wrong' || verdict === 'close') next.wrong++;
  return { ...history, [itemId]: next };
}

/** Pure: per-form summary of a history map. */
export function keigoSummary(history = {}, items = KEIGO_DRILL) {
  const out = {};
  for (const f of Object.keys(KEIGO_FORMS)) out[f] = { total: 0, seen: 0, right: 0 };
  for (const it of items) {
    const s = out[it.form]; if (!s) continue;
    s.total++;
    const h = history[it.id];
    if (h) { s.seen++; if (h.right > h.wrong) s.right++; }
  }
  return out;
}

// ═════════════════════════════ email & chat phrases ═════════════════════════════
// slot: opening | body | closing · to: 'client' (社外) | 'internal' (社内) | 'both'
// chat: the lighter Slack/Teams version (or '' when the email line is already fine in chat, or 'none' when it isn't used in chat)
export const EMAIL_PHRASES = [
  { id: 'osewa', slot: 'opening', to: 'client', ja: 'お世話になっております。', en: 'Thank you for your continued support. (the standard first line to anyone outside the company)', chat: 'none', note: 'The default first line to anyone outside the company you already deal with (many people use it even on a first email, but 初めてご連絡いたします is better there). Not used internally.' },
  { id: 'otsukare', slot: 'opening', to: 'internal', ja: 'お疲れ様です。', en: 'Hi / thanks for your work. (the standard internal opener)', chat: 'お疲れ様です！', note: 'Internal email and chat. In chat, many teams skip it after the first message of the day.' },
  { id: 'hajimete', slot: 'opening', to: 'client', ja: '初めてご連絡いたします。〇〇株式会社の山田と申します。', en: 'I’m contacting you for the first time. My name is Yamada from 〇〇.', chat: 'none', note: 'First contact. 突然のご連絡失礼いたします is also common.' },
  { id: 'totsuzen', slot: 'opening', to: 'client', ja: '突然のご連絡失礼いたします。', en: 'Please excuse this sudden message.', chat: 'none', note: 'Cold email / first contact.' },
  { id: 'gobusata', slot: 'opening', to: 'both', ja: 'ご無沙汰しております。', en: 'It’s been a long time.', chat: 'お久しぶりです！', note: 'After months without contact.' },
  { id: 'senjitsu', slot: 'opening', to: 'both', ja: '先日はありがとうございました。', en: 'Thank you for the other day.', chat: '先日はありがとうございました！', note: 'After a meeting or visit — very natural second line.' },
  { id: 'sassoku', slot: 'opening', to: 'both', ja: '早速のご返信ありがとうございます。', en: 'Thank you for your quick reply.', chat: '早速ありがとうございます！', note: '' },
  { id: 'renraku-arigatou', slot: 'opening', to: 'both', ja: 'ご連絡いただきありがとうございます。', en: 'Thank you for getting in touch.', chat: 'ありがとうございます！', note: '' },
  { id: 'ken', slot: 'body', to: 'both', ja: '〇〇の件でご連絡いたしました。', en: 'I’m writing about 〇〇.', chat: '〇〇の件です。', note: 'Say what it’s about right away. In chat: 〇〇の件、共有です / 〇〇の件で相談です.' },
  { id: 'tenpu', slot: 'body', to: 'client', ja: '資料を添付いたしましたので、ご確認ください。', en: 'I’ve attached the documents — please take a look.', chat: '資料添付しました、ご確認お願いします！', note: 'ご査収ください is the more formal written version.' },
  { id: 'osoreirimasuga', slot: 'body', to: 'both', ja: 'お忙しいところ恐れ入りますが、〜', en: 'Sorry to trouble you when you’re busy, but…', chat: 'お忙しいところすみません、〜', note: 'Cushion before a request (クッション言葉).' },
  { id: 'saiwai', slot: 'body', to: 'both', ja: '〜いただけますと幸いです。', en: 'I’d be grateful if you could…', chat: '〜していただけると助かります！', note: 'Soft request. 助かります is the friendly internal version.' },
  { id: 'kanou', slot: 'body', to: 'client', ja: '〜していただくことは可能でしょうか。', en: 'Would it be possible for you to…?', chat: '〜ってできますか？', note: 'Polite way to ask for something that might be a big ask.' },
  { id: 'kakunin-onegai', slot: 'closing', to: 'both', ja: 'ご確認のほど、よろしくお願いいたします。', en: 'Thank you in advance for checking.', chat: 'ご確認お願いします！', note: '' },
  { id: 'yoroshiku', slot: 'closing', to: 'both', ja: 'よろしくお願いいたします。', en: '(standard sign-off — “thanks / best regards”)', chat: 'よろしくお願いします！', note: 'Every business email ends with this. In chat, いたします → します, and 🙏 or a reaction is common.' },
  { id: 'hikitsuzuki', slot: 'closing', to: 'client', ja: '引き続きよろしくお願いいたします。', en: 'I look forward to continuing to work with you.', chat: '引き続きよろしくお願いします！', note: 'Mid-project.' },
  { id: 'nanitozo', slot: 'closing', to: 'client', ja: '何卒よろしくお願い申し上げます。', en: 'Thank you very much in advance. (very formal)', chat: 'none', note: 'For big requests, apologies, or very senior readers.' },
  { id: 'fumei', slot: 'closing', to: 'client', ja: 'ご不明な点がございましたら、お気軽にお問い合わせください。', en: 'If anything is unclear, please feel free to ask.', chat: 'わからないところあれば聞いてください！', note: '' },
  { id: 'toriisogi', slot: 'closing', to: 'internal', ja: '取り急ぎ、ご連絡まで。', en: 'Just a quick note for now.', chat: '取り急ぎ共有です！', note: 'Some people find 取り急ぎ abrupt toward clients or senior people — safer internally.' },
  { id: 'ijou', slot: 'closing', to: 'both', ja: '以上、よろしくお願いいたします。', en: 'That’s all — thank you.', chat: '', note: 'Common in internal emails and announcements.' },
  { id: 'chat-shouchi', slot: 'body', to: 'internal', ja: '承知しました。', en: 'Understood. (safe with anyone senior)', chat: '承知しました！', note: '了解です is fine with peers; many people avoid 了解 toward seniors and clients.' },
  { id: 'chat-kakunin', slot: 'body', to: 'internal', ja: '確認しました。', en: 'I’ve checked it / seen it.', chat: '確認しました！', note: 'In chat, a ✅ or 👀 reaction often replaces this.' },
  { id: 'chat-taiou', slot: 'body', to: 'internal', ja: 'こちらで対応します。', en: 'I’ll handle it.', chat: '対応します！', note: '' },
  { id: 'chat-mention', slot: 'opening', to: 'internal', ja: '〇〇さん　お疲れ様です。', en: '(chat) @-mention + greeting', chat: '@〇〇さん お疲れ様です！', note: 'Chat messages to one person usually start with a mention and the person’s name + さん.' },
];

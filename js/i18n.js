(function (global) {
  "use strict";

  var JA = {
    reviewLink: "確認用の設定",
    stepNotes: "注意事項",
    stepInfo: "情報入力",
    stepWhen: "日時選択",
    stepConfirm: "内容確認",
    stepDone: "完了",
    title: "空港送迎のご予約",
    lead: "レンタカーをご予約済みのお客さま向けの、那覇空港またはモノレール赤嶺駅と店舗の間の送迎予約です。貸出時と返却時を、まとめて予約できます。",
    repNo: "代表受付番号",
    repHint: "レンタカーの予約案内に記載された受付番号を入力してください。",
    repPh: "例：r0002ZA1QU",
    companions: "同行する方の受付番号",
    companionsHint: "一緒に送迎する方がいる場合だけ追加してください。備考とは別に記録します。",
    companionPh: "同行する方の受付番号",
    addCompanion: "受付番号を追加",
    remove: "削除",
    name: "予約者氏名",
    nameHint: "レンタカーのご予約と同じ氏名を入力してください。",
    email: "メールアドレス",
    emailHint: "ご案内は代表の方のメールアドレスにお送りします。",
    phone: "電話番号（国番号付き）",
    outDate: "レンタカー貸出日",
    inDate: "レンタカー返却日",
    dateHint: "送迎を予約できるのは、各日の前日20:00までです。",
    pickupSection: "貸出時の送迎",
    returnSection: "返却時の送迎",
    choiceBook: "送迎を予約する",
    choiceNone: "送迎不要",
    choiceLater: "後で予約する",
    roundTripHint: "貸出と返却を、このまままとめて予約できます。片方だけでも予約できます。",
    note: "備考",
    noteHint: "荷物の大きさや、店舗に伝えたいことがあれば入力してください。",
    optional: "任意",
    required: "必須",
    nextWhen: "日時を選ぶ",
    nextConfirm: "内容を確認する",
    back: "戻る",
    editInput: "入力内容を修正",
    editWhen: "日時を修正",
    placePickup: "お迎え場所",
    placeReturn: "送迎先",
    placeAirport: "那覇空港",
    placeAkamine: "モノレール赤嶺駅",
    vehicles: "送迎車の利用台数",
    vehiclesHint: "受付番号が1件のときは1〜8名で送迎車1台です。2件以上のときは1〜9名が1台、10〜18名が2台です。2台は同じ時刻に空きが2台分あるときだけ確定します。",
    carsJudged: "この人数の送迎車は{n}台です。同じ時刻に{n}台分の空きがあるときだけ確定します。",
    shuttleCar: "送迎車{n}",
    paxConsult: "19名以上は、この画面では確定できません。店舗へご相談ください。",
    paxSingle: "受付番号が1件の場合、9名以上の送迎はお申し込みいただけません。複数のレンタカーをご予約の場合は、同行する方の受付番号を追加してください。",
    paxSingleHint: "レンタカーの受付番号が1件の場合、送迎をご利用いただける人数は最大8名です。",
    paxSingleResize: "受付番号が1件になる場合、送迎をご利用いただける人数は最大8名です。人数をご確認ください。9名以上での送迎をご希望の場合は、店舗へお問い合わせください。",
    flightKind: "フライトの種類",
    flightKindRequired: "国内線か国際線を選択してください。",
    flightDomestic: "国内線は、飛行機の到着予定時刻以降の送迎時刻を選んでください。",
    flightIntl: "国際線は、飛行機の到着予定時刻から60分後以降の送迎時刻を選んでください。",
    flightIntlNote: "入国審査やお荷物の受け取りに時間がかかる場合がございます。飛行機の到着予定時刻から90分程度の余裕をもって、送迎時間をお選びください。",
    flightEmpty: "条件に合う送迎時刻がありません。店舗へご相談ください。",
    docVersion: "文書バージョン",
    docEffective: "適用日",
    docNoPdf: "このモックには同意文書のPDFファイルがありません。上の文面と貸渡約款のリンクが、同意時点の内容です。",
    flightCleared: "到着予定またはフライトの種類が変わったため、送迎時刻を選び直してください。",
    waitUnavailable: "この時刻は選べません。別の時刻を選ぶか、店舗へご相談ください。",
    domestic: "国内線",
    international: "国際線",
    oneRentalNote: "受付番号が1件の場合、送迎をご利用いただける人数は最大8名です。9名以上は、同行する方の受付番号を追加してください。",
    checkinEntry: "オンラインチェックイン・送迎予約はこちら",
    checkinTitle: "オンラインチェックイン",
    checkinFormYes: "レンタカーの予約確認メールに記載されている受付番号と、ご予約者さまの情報を入力してください。",
    checkinFormNo: "レンタカーの予約確認メールに記載されている受付番号と、ご予約者さまの氏名、メールアドレスを入力してください。",
    checkinRepNo: "レンタカーの受付番号",
    checkinExtraTitle: "複数のレンタカー予約をまとめて送迎予約する方へ",
    checkinExtraBody: "ご家族やご友人など、別々にレンタカーをご予約された方と同じ日時・場所で送迎を利用する場合は、ほかの予約の受付番号を追加してください。",
    checkinExtraNote: "同じレンタカーに乗車される方の追加は不要です。",
    checkinExtraAdd: "＋ ほかの予約の受付番号を追加する",
    checkinExtraMore: "＋ さらに受付番号を追加する",
    checkinExtraLabel: "追加の受付番号",
    checkinProceed: "チェックインを完了して送迎予約へ進む",
    checkinFinish: "チェックインを完了する",
    checkinConsent: "チェックインの注意事項を確認し、同意します。",
    checkinBridge: "那覇空港またはモノレール赤嶺駅と店舗の間を送迎しています。必要であればご利用ください。",
    checkinAsk: "送迎予約を希望しますか",
    checkinNo: "送迎予約を希望しない",
    checkinYes: "送迎予約を希望する",
    checkinNext: "必要情報へ",
    checkinSave: "保存する",
    checkinSaved: "送迎を使わないチェックインを保存しました。送迎の取消では、この完了は消えません。",
    checkinDoneTitle: "オンラインチェックイン完了",
    checkinDoneLead: "オンラインチェックインが完了しています。",
    procedureTitle: "お手続き内容",
    guestName: "ご予約者氏名",
    checkinWord: "チェックイン",
    checkinStateDone: "完了",
    shuttleService: "送迎サービス",
    shuttleUnused: "利用しない",
    shuttleUnusedLead: "送迎は利用していません。",
    shuttleAbout: "送迎サービスについて",
    shuttleLater: "送迎をご希望の場合は、後からお申し込みいただけます。",
    bookShuttle: "送迎を予約する",
    bookChoose: "予約する送迎を選んでください。",
    bookPickup: "貸出時の送迎を予約する",
    bookReturn: "返却時の送迎を予約する",
    checkinNotesLink: "チェックイン時の注意事項を確認する",
    checkinMailOffer: "送迎をご希望の場合は、受付期限内であれば次のリンクからお申し込みいただけます。",
    checkinMailNotes: "チェックイン時の注意事項は、次のページで確認できます。",
    checkinVersion: "文面版",
    checkinUrlUnknown: "貸渡約款本体のURLは、提供PDFの文字からは確認できません。店舗での貸渡証への署名を省略できるとは案内しません。",
    resizeLead: "送迎を取り消す操作とは別です。レンタカーの予約自体は変更しません。",
    resizeReview: "確認する",
    resizeApply: "この内容で変更する",
    resizePast: "時刻を過ぎているため変更できません。",
    resizeAction: "団体の人数変更",
    resizeIncrease: "締切後の増員・増車は、この画面では変更できません。店舗へご相談ください。",
    resizeAlphard: "別車両で手配済みの送迎は、この画面では変更できません。店舗へご相談ください。",
    pastShuttle: "送迎時刻を過ぎた分は変更できません。",
    staffReason: "締切後の登録・日時変更には、内部用の対応理由が必要です。",
    newRepRequired: "残る受付番号から、新しい代表番号を選んでください。",
    newRepContact: "新しい代表者の氏名、メール、電話を確認してください。",
    resizeNumber: "選択した受付番号は、この予約にありません。",
    resizeSlot: "増やす台数の空きがありません。変更は保存していません。",
    vehicle1: "1台（定員9名）",
    vehicle2: "2台（1台あたり定員9名）",
    pax: "利用人数（子どもを含む）",
    luggage: "大きな荷物の個数",
    luggageHint: "荷物の大きさや量によっては、積みきれない場合があります。大きなお荷物や、お荷物が多い場合は備考にご記入ください。",
    shuttleDate: "送迎日",
    dateFixed: "レンタカーの貸出日・返却日と同じ日です。別の日は選べません。",
    pickTime: "時刻を選択",
    returnTimeLabel: "返却送迎の予約時刻",
    pickupTimeLabel: "お迎え時刻",
    flightNo: "到着便名",
    flightDate: "飛行機の到着予定日",
    flightTime: "飛行機の到着予定時刻",
    flightHint: "到着予定時刻と、お迎え時刻は別の項目です。日本時間で入力してください。",
    timeNote: "お迎え時刻は、飛行機の到着時刻ではありません。荷物の受け取りや入国手続きの時間も見て、集合場所に来られる時刻を選んでください。",
    outsideHours: "9:00から19:40以外の時間は、通常の予約の対象外です。営業時間外は別途ご相談ください。",
    noneLine: "送迎不要です。日時の入力はありません。",
    laterLine: "未予約です。あとから予約できます。",
    tooFarTitle: "返却日は、いま予約できる期間より先です",
    tooFarBody: "貸出時だけ予約し、返却時は後で予約できます。返却の予約受付開始日は {opens} です。",
    closedBody: "この日付は受付期限を過ぎているため、この画面では予約できません。",
    deadlineLine: "{side}の受付締切：{when}",
    deadlineClosed: "選択された送迎日の受付は終了しました。入力中の内容は保持しています。送迎については Sample@example.jp へご相談ください。",
    processing: "処理中です。受信結果が出るまで、この画面のままお待ちください。",
    processingShort: "処理中",
    copyMail: "アドレスをコピー",
    copiedMail: "コピーしました",
    consultMail: "問い合わせ先",
    pastBody: "この日付は過ぎているため、予約できません。",
    availSlot: "空き{n}台",
    availOne: "空き1台",
    fullSlot: "満枠",
    closedSlot: "受付停止",
    confirmTitle: "予約内容の確認",
    confirmLead: "内容をご確認のうえ、予約を確定してください。",
    submit: "この内容で予約を確定",
    submitNote: "確定すると、その場で予約が成立します。メールの返信をお待ちいただく必要はありません。",
    noticesTitle: "送迎予約に関する注意事項",
    notice1: "道路状況により、送迎の時刻が前後する場合があります。",
    notice2: "お迎え時刻は飛行機の到着時刻とは別です。荷物の受け取りや入国手続きの時間も考慮して選んでください。",
    notice3: "送迎は、レンタカーの貸出当日と返却当日のみです。",
    notice4: "9:00から19:40以外は通常の予約対象外です。営業時間外は別途ご相談ください。",
    noticeDeadline: "予約・変更は、各送迎日の前日20:00まで受け付けます。",
    notice5: "状況により、ほかのお客さまとの相乗りをお願いする場合があります。",
    notice6: "荷物の大きさや量によっては、積みきれない場合があります。大きなお荷物や、お荷物が多い場合は備考にご記入ください。",
    notice7: "予約は、最後の確認画面で予約確定を押した時点で成立します。",
    notice8: "変更は、取り消したあとで再度予約してください。取り消すと元の枠は保持されず、同じ時刻を再び選べない場合があります。",
    noticeLate: "予約の時刻に遅れた場合、および飛行機が遅れた場合、原則としてお待ちできません。",
    noticeLateHow: "送迎予約票の紛失、遅延、当日の変更、道に迷ったときの連絡先は Sample@example.jp です。この画面からメールは送信しません。前日20:00以降の再予約や当日の変更は、このメールでご相談ください。",
    noticeTaxi: "ご希望の送迎時間が満員などの理由により送迎対応ができなかった場合は、那覇空港と当店の間に限りタクシー代を補助いたします。対象区間は那覇空港と当店の直行のみです。補助は受付番号ごとに片道1,500円です。貸出と返却の両方が対象のときは、受付番号ごとに3,000円です。受付番号が2件で片道なら合計3,000円、往復なら合計6,000円です。人数では変わりません。貸出時は領収書をご提出ください。返却時の空港行きは、対象の受付番号ごとに1,500円を店頭でキャッシュバックします。途中下車は対象外です。タクシーはご自身で手配します。赤嶺駅は対象外です。確定した送迎に遅れた場合は自己負担です。",
    noticeTaxiLink: "タクシー利用の案内",
    notesTitle: "ご予約の前に",
    notesLead: "注意事項をご確認ください。同意いただくと、入力へ進みます。",
    shuttleFromHere: "ここからは送迎予約です",
    shuttleFromHereLead: "オンラインチェックインは完了しています。ここからは、那覇空港またはモノレール赤嶺駅と店舗の間の送迎を予約します。下の送迎予約に関する注意事項をご確認ください。",
    shuttleConsent: "送迎予約に関する注意事項を確認し、同意します",
    shuttleNotesNext: "送迎予約の入力へ進む",
    stepShuttleNotes: "送迎注意",
    notesNext: "入力へ進む",
    agreedNote: "注意事項への同意を確認しています。",
    reviewNotes: "注意事項を見る",
    taxiGuideTitle: "タクシー利用の案内",
    taxiGuideBody: "ご希望の送迎時間が満員などの理由により送迎対応ができなかった場合は、那覇空港と当店の間に限りタクシー代を補助いたします。\n・対象区間：那覇空港 ⇄ 当店（直行のみ）\n・補助金額：受付番号ごとに片道1,500円。貸出と返却の両方が対象なら受付番号ごとに3,000円。受付番号2件の片道は合計3,000円、往復は合計6,000円。人数では変わりません。\n・貸出時：那覇空港から当店までのタクシー領収書をご提出ください。\n・返却時：当店から那覇空港までの場合は、対象の受付番号ごとに1,500円を店頭でキャッシュバックします。\n・途中でほかの場所への立ち寄りがないことが条件です。\n・タクシーはお客さまご自身で手配してください。\n・片道1,500円を超える差額はお客さま負担となります。\n赤嶺駅の発着は補助の対象外です。確定した送迎に遅れた場合も自己負担です。このモックではタクシー補助の精算機能はありません。",
    guideBack: "注意事項へ戻る",
    mailLate: "予約の時刻に遅れた場合、および飛行機が遅れた場合、原則としてお待ちできません。確定した送迎に間に合わなかったタクシー代は自己負担です。紛失・遅延・当日変更・道に迷ったときの連絡先は Sample@example.jp です。",
    consent: "注意事項を確認し、同意します",
    sidePickup: "貸出時",
    sideReturn: "返却時",
    statusBooked: "予約済み",
    statusNone: "送迎不要",
    statusLater: "未予約",
    statusCancelled: "取消済み",
    statusWaiting: "キャンセル待ち（送迎未確定）",
    statusAlphard: "別車両送迎手配済み",
    statusTaxi: "タクシー案内済み・繰上げ待機",
    returnVisitTime: "送迎車の出発時刻は{time}です。返却のお手続きがあるため、10分前の{arrive}までに店舗へお越しください。",
    returnShopShuttle: "■返却後に店舗からの送迎をご利用の場合",
    carLine: "送迎{n}",
    waitStopped: "この時刻は選べません。別の時刻を選ぶか、店舗へご相談ください。",
    waitNotNeeded: "空きがあるため、キャンセル待ちにはできません。通常の予約を確定してください。",
    waitAction: "キャンセル待ちで申し込む",
    waitNote: "この送迎はまだ確定していません。空きが出た場合に自動で繰り上げ、メールでお知らせします。",
    doneWaitTitle: "キャンセル待ちを受け付けました",
    doneWaitLead: "送迎はまだ確定していません。空きが出た場合に自動で繰り上げ、メールでお知らせします。",
    doneWaitMixed: "キャンセル待ちにした方向は、まだ確定していません。予約済みの方向は成立しています。",
    waitBoth: "貸出時・返却時のキャンセル待ちを受け付けました。どちらの送迎もまだ確定していません。空きが出た場合に自動で繰り上げ、メールでお知らせします。",
    waitPickupFirm: "貸出時のキャンセル待ちを受け付けました。返却時の送迎予約は確定しています。空きが出た場合に自動で繰り上げ、メールでお知らせします。",
    waitReturnFirm: "貸出時の送迎予約は確定しています。返却時はキャンセル待ちです。空きが出た場合に自動で繰り上げ、メールでお知らせします。",
    waitPickupNone: "貸出時のキャンセル待ちを受け付けました。貸出時の送迎はまだ確定していません。返却時の送迎は不要です。空きが出た場合に自動で繰り上げ、メールでお知らせします。",
    waitReturnNone: "返却時のキャンセル待ちを受け付けました。返却時の送迎はまだ確定していません。貸出時の送迎は不要です。空きが出た場合に自動で繰り上げ、メールでお知らせします。",
    waitPickupLater: "貸出時のキャンセル待ちを受け付けました。貸出時の送迎はまだ確定していません。返却時はまだ予約していません。空きが出た場合に自動で繰り上げ、メールでお知らせします。",
    waitReturnLater: "返却時のキャンセル待ちを受け付けました。返却時の送迎はまだ確定していません。貸出時はまだ予約していません。空きが出た場合に自動で繰り上げ、メールでお知らせします。",
    waitPickupOnly: "貸出時のキャンセル待ちを受け付けました。貸出時の送迎はまだ確定していません。空きが出た場合に自動で繰り上げ、メールでお知らせします。",
    waitReturnOnly: "返却時のキャンセル待ちを受け付けました。返却時の送迎はまだ確定していません。空きが出た場合に自動で繰り上げ、メールでお知らせします。",
    previewTitleWait: "キャンセル待ちの申込内容の確認",
    previewTitleMixed: "送迎予約・キャンセル待ちの申込内容の確認",
    previewPickupNone: "貸出時の送迎は満枠のため、キャンセル待ちとしてお申し込みいただきます。この時点では送迎予約は確定していません。返却時の送迎は不要です。空きが出た場合は、自動で繰り上げてメールでお知らせします。",
    previewReturnNone: "返却時の送迎は満枠のため、キャンセル待ちとしてお申し込みいただきます。この時点では送迎予約は確定していません。貸出時の送迎は不要です。空きが出た場合は、自動で繰り上げてメールでお知らせします。",
    previewMixedPickup: "貸出時はキャンセル待ち、返却時は通常の送迎予約としてお申し込みいただきます。貸出時の送迎は、この申込では確定しません。空きが出た場合は、自動で繰り上げてメールでお知らせします。",
    previewMixedReturn: "貸出時は通常の送迎予約、返却時はキャンセル待ちとしてお申し込みいただきます。返却時の送迎は、この申込では確定しません。空きが出た場合は、自動で繰り上げてメールでお知らせします。",
    previewAddPickup: "貸出時は満枠のため、キャンセル待ちとしてお申し込みいただきます。この時点では貸出時の送迎は確定していません。返却時の送迎予約は、すでに確定しています。空きが出た場合は、自動で繰り上げてメールでお知らせします。",
    previewAddReturn: "返却時は満枠のため、キャンセル待ちとしてお申し込みいただきます。この時点では返却時の送迎は確定していません。貸出時の送迎予約は、すでに確定しています。空きが出た場合は、自動で繰り上げてメールでお知らせします。",
    previewBoth: "貸出時・返却時ともにキャンセル待ちとしてお申し込みいただきます。現時点では、どちらの送迎も確定していません。空きが出た場合は、自動で繰り上げてメールでお知らせします。",
    previewPickupLater: "貸出時は満枠のため、キャンセル待ちとしてお申し込みいただきます。この時点では貸出時の送迎は確定していません。返却時は、今回は予約せず後日予約します。空きが出た場合は、自動で繰り上げてメールでお知らせします。",
    previewReturnLater: "返却時は満枠のため、キャンセル待ちとしてお申し込みいただきます。この時点では返却時の送迎は確定していません。貸出時は、今回は予約せず後日予約します。空きが出た場合は、自動で繰り上げてメールでお知らせします。",
    previewPickupOnly: "貸出時は満枠のため、キャンセル待ちとしてお申し込みいただきます。この時点では貸出時の送迎は確定していません。空きが出た場合は、自動で繰り上げてメールでお知らせします。",
    previewReturnOnly: "返却時は満枠のため、キャンセル待ちとしてお申し込みいただきます。この時点では返却時の送迎は確定していません。空きが出た場合は、自動で繰り上げてメールでお知らせします。",
    previewBtnWait: "この内容でキャンセル待ちを申し込む",
    previewBtnMixed: "この内容で送迎予約・キャンセル待ちを申し込む",
    previewBtnBoth: "往復のキャンセル待ちを申し込む",
    doneNoneTitle: "送迎を利用しない内容を保存しました",
    doneNoneLead: "送迎予約は完了していません。貸出時・返却時とも、送迎は不要です。",
    doneLaterTitle: "内容を保存しました",
    doneLaterLead: "送迎予約はまだ完了していません。予約していない方向は、後日お申し込みください。",
    resizeConsent: "新しい代表者の同意がないため、代表者の交代と人数の変更は保存していません。以前の同意記録のままです。",
    shuttleUseTitle: "送迎のご利用について",
    shuttleUseLead: "オンラインチェックインで登録した情報を使用します。",
    editRegistered: "登録情報を修正する",
    docMissing: "同意時の文書を取得できません",
    docMissingBody: "保存された文書と言語の組み合わせが見つかりません。別の版や別の言語で代用していません。",
    openPdf: "PDFを開く",
    dateInvalid: "存在する日付を入力してください。",
    numberTaken: "この受付番号は、別の申込で使われています。",
    mapLink: "地図を開く",
    photoPending: "集合場所の画像は未支給です。場所は文章と地図リンクで確認してください。",
    people: "{n}名",
    luggageCount: "荷物 {n}個",
    vehicleCount: "送迎車 {n}台",
    returnVisit: "表示の時刻は、手続き後に送迎車が出発する時刻です。10分前までに店舗へお越しください。",
    flightLabel: "到着便",
    arrivalWarn: "到着予定時刻が、お迎え時刻より後になっています。集合場所に来られる時刻を選んでください。",
    slotBanner: "空きが足りないため、予約は確定していません。日時を選び直してください。片方だけが確定することはありません。",
    doneTitle: "送迎の予約が完了しました",
    doneLead: "下記の内容で承りました。",
    mailOk: "ご入力のメールアドレスと店舗へ、案内を用意しました。",
    mailFail: "予約は成立しています。案内の用意ができませんでした。",
    viewBooking: "予約内容を確認する",
    viewMail: "案内の内容を見る",
    newBooking: "別の予約を入力する",
    meetingTitle: "集合場所",
    meetingAirport: "那覇空港の国内線・国際線とも、国内線1階の指定の集合場所です。到着後の連絡は、通常は不要です。",
    meetingAkamine: "【レンタル日当日の送迎車集合場所(モノレール赤嶺駅の場合)】\nモノレール赤嶺駅の南口を出て下記の集合場所へお越しください。\nhttps://maps.app.goo.gl/1HtRxMHYUZ1FvQtr7",
    guideAirportTitle: "【レンタル日当日の送迎車集合場所（那覇空港の場合）】",
    guidePdfLink: "集合場所の案内（PDF）",
    guideFloor: "国内線1F",
    guideStep1: "⓵ゲートから外に出てください",
    guideStep2: "道路を横断し、右へ進んでください",
    guideStep3: "真っ直ぐ進みます",
    guideStep4: "1番奥まで進みます",
    guideStep5: "送迎場所に到着です。こちらで送迎車をお待ちください。ドライバーへ「送迎車チケット番号」を見せて乗車してください。",
    guideVehicles: "3台の内どちらかの車両で送迎致します。",
    guideLateTitle: "■ 時間厳守のお願い",
    guideLateBody: "他のお客様への影響を避けるため、送迎時間に合わせてご準備をお願いいたします。\nお客様の到着が遅れた場合でも、原則としてお待ちすることはできません。あらかじめご了承ください。\nもし送迎時間に遅れた場合はお客様ご自身でタクシー等をご利用ください。この場合の費用はお客様ご負担となります。",
    guideAgainTitle: "■送迎車を再度リクエスト予約希望の場合",
    guideAgainBody: "ご希望の場合は別の時間枠で空きがある場合にのみ可能です。ご希望の場合はメールにてお問合せください。\n※当日のリクエスト予約は確認に時間がかかるためお時間をいただきます。予めご了承ください。",
    guideTaxiTitle: "■店舗までタクシーをご利用の方へ",
    guideTaxiBody: "那覇空港から店舗まで ・所要時間：約10分",
    guideTaxiLink: "那覇空港のタクシー乗り場はこちら",
    guideAkamineTitle: "【レンタル日当日の送迎車集合場所(モノレール赤嶺駅の場合)】",
    guideAkamineBody: "モノレール赤嶺駅の南口を出て下記の集合場所へお越しください。",
    photoLabel: "集合場所の案内画像",
    photoNote: "案内画像は、用意できしだいこちらに表示します。上の文章でも場所を確認できます。",
    viewTitle: "予約内容",
    notFound: "このリンクでは予約が見つかりません。",
    cancelAction: "この送迎を取り消す",
    bookAction: "この送迎を予約する",
    rebookAction: "再予約する",
    cancelClosed: "受付期限を過ぎているため、この画面では取り消せません。店舗へご相談ください。",
    cancelTitle: "送迎の取消",
    cancelLead: "{side}の送迎を取り消します。",
    cancelWarn: "取り消すと、この枠は保持されません。希望の時刻や、いまの時刻を再び取れない場合があります。変更は、取消のあとで再度予約してください。",
    cancelOther: "もう一方の送迎と、これまでの履歴は残ります。",
    cancelDo: "この送迎を取り消す",
    cancelledTitle: "送迎を取り消しました",
    cancelledLead: "{side}の送迎を取り消しました。もう一方の予約は残っています。",
    backToBooking: "予約内容へ戻る",
    addTitle: "送迎を予約する",
    rebookTitle: "送迎を再予約する",
    addLead: "未予約だった{side}の送迎を予約します。",
    rebookLead: "{side}の送迎を、あらためて予約します。以前の枠は保持されていません。",
    mailTitle: "案内の内容",
    mailCustomer: "お客さまへの案内",
    mailShop: "店舗への案内",
    mailSent: "用意できています",
    mailFailed: "用意できていません。予約は残っています。",
    staffFooter: "スタッフ向け画面",
    repShort: "代表",
    companionShort: "同行",
    noneShort: "なし",
    sameDayNote: "貸出日と返却日が同じ場合、同じ時刻を選ぶと、その時刻の送迎車を両側で使います。",
    repRequired: "代表受付番号を入力してください。",
    nameRequired: "予約者氏名を入力してください。",
    emailRequired: "メールアドレスを入力してください。",
    emailInvalid: "メールアドレスの形式をご確認ください。",
    phoneRequired: "国番号付きの電話番号を入力してください。",
    outRequired: "レンタカー貸出日を入力してください。",
    inRequired: "レンタカー返却日を入力してください。",
    dateOrder: "返却日は貸出日以降にしてください。",
    choiceRequired: "送迎の要否を選んでください。",
    placeRequired: "場所を選んでください。",
    vehiclesRequired: "送迎車の利用台数を選んでください。",
    paxRequired: "利用人数を入力してください。",
    paxCap: "{vehicles}台の定員は{cap}名です。台数を変えるか、人数をご確認ください。",
    luggageInvalid: "荷物の個数は0以上の整数で入力してください。",
    timeRequired: "時刻を選んでください。",
    flightRequired: "到着便名を入力してください。",
    flightDateRequired: "飛行機の到着予定日を入力してください。",
    flightTimeRequired: "飛行機の到着予定時刻を入力してください。",
    windowPast: "この日付は過ぎているため、予約できません。",
    windowClosed: "この日付は受付期限を過ぎています。前日の20:00まで受け付けています。",
    windowTooFar: "この日付は受付できる期間より先です。受付開始日は{opens}です。",
    windowMissing: "日付を入力してください。",
    dupInternal: "同じ受付番号が繰り返されています。",
    dupExternal: "受付番号 {number} は、{side}ですでに使われています。同じ受付番号の送迎を追加する場合は、完了メールのリンクから操作してください。",
    phoneInvalid: "電話番号は、数字が8桁以上15桁以内になるように入力してください。スペースとハイフンは使えます。",
    flightAfterPickup: "到着予定が、お迎えの日時より後になっています。集合場所に来られる日時を選んでください。",
    sameDayOrder: "貸出日と返却日が同じ場合は、返却送迎の予約時刻を貸出送迎より後にしてください。",
    pastRentalHint: "返却だけを予約する場合は、すでに貸出済みの日付も選べます。",
    addLangNote: "この画面で選んでいる言語で、追加の案内を作ります。",
    consentRequired: "注意事項への同意が必要です。",
    checkinRequired: "オンラインチェックインの完了が必要です。",
    checkinUsed: "このチェックインでは、すでに送迎の登録があります。完了メールのリンクから確認してください。",
    sideNotOpen: "この送迎は、いまの状態では予約できません。",
    nothingToCancel: "取り消す送迎がありません。",
    summaryError: "入力内容をご確認ください。"
  };

  var EN = {
    reviewLink: "Review settings",
    stepNotes: "Notes",
    stepInfo: "Details",
    stepWhen: "Schedule",
    stepConfirm: "Confirm",
    stepDone: "Done",
    title: "Airport transfer booking",
    lead: "For guests who already have a rental car reservation. Book a transfer between Naha Airport or Akamine Station and the shop. You can book the departure and return together.",
    repNo: "Main reservation number",
    repHint: "Enter the number shown on your rental car reservation.",
    repPh: "Example: r0002ZA1QU",
    companions: "Reservation numbers of people traveling with you",
    companionsHint: "Add these only when other people share the transfer. They are stored separately from the note.",
    companionPh: "Reservation number",
    addCompanion: "Add a number",
    remove: "Remove",
    name: "Name",
    nameHint: "Use the same name as the rental car reservation.",
    email: "Email address",
    emailHint: "Messages are sent to the main contact.",
    phone: "Phone number with country code",
    outDate: "Rental start date",
    inDate: "Rental return date",
    dateHint: "Transfers can be booked until 20:00 on the day before each transfer.",
    pickupSection: "Transfer at rental start",
    returnSection: "Transfer at rental return",
    choiceBook: "Book a transfer",
    choiceNone: "No transfer needed",
    choiceLater: "Book later",
    roundTripHint: "You can book both directions now. Booking only one direction is also fine.",
    note: "Note",
    noteHint: "Tell us about large luggage or anything the shop should know.",
    optional: "Optional",
    required: "Required",
    nextWhen: "Choose the time",
    nextConfirm: "Review the booking",
    back: "Back",
    editInput: "Edit details",
    editWhen: "Edit the time",
    placePickup: "Pickup point",
    placeReturn: "Drop-off point",
    placeAirport: "Naha Airport",
    placeAkamine: "Akamine Station",
    vehicles: "Number of shuttle vehicles",
    vehiclesHint: "One reception number allows 1–8 people in 1 vehicle. Two or more numbers allow 1–9 in 1 vehicle and 10–18 in 2. Both vehicles must be free at the same time.",
    carsJudged: "This party uses {n} shuttle vehicle(s). Both must be free at the same time when 2 are needed.",
    shuttleCar: "Shuttle {n}",
    paxConsult: "Parties of 19 or more cannot be confirmed here. Please contact the shop.",
    paxSingle: "With one rental reception number, a shuttle for 9 or more people cannot be requested. If you have more than one rental, add the other reception numbers.",
    paxSingleHint: "With one rental reception number, a shuttle is available for up to 8 people.",
    paxSingleResize: "If only one reception number remains, the shuttle is limited to 8 people. Please check the number of people. For 9 or more, contact the shop.",
    flightKind: "Flight type",
    flightKindRequired: "Select domestic or international.",
    flightDomestic: "For a domestic flight, choose a shuttle time at or after the scheduled arrival.",
    flightIntl: "For an international flight, choose a shuttle time at least 60 minutes after the scheduled arrival.",
    flightIntlNote: "Immigration and baggage claim can take time. Please allow about 90 minutes after the scheduled arrival when you choose a shuttle time.",
    flightEmpty: "No shuttle time matches these conditions. Please contact the shop.",
    docVersion: "Document version",
    docEffective: "Effective date",
    docNoPdf: "This mock does not include the consent PDF file. The text above and the rental-terms link are the content agreed at the time.",
    flightCleared: "The arrival time or flight type changed, so please choose the shuttle time again.",
    waitUnavailable: "This time cannot be selected. Choose another time, or contact the shop.",
    domestic: "Domestic",
    international: "International",
    oneRentalNote: "With one reception number, a shuttle is available for up to 8 people. For 9 or more, add the other reception numbers.",
    checkinEntry: "Online check-in and shuttle booking",
    checkinTitle: "Online check-in",
    checkinFormYes: "Enter the reservation number from your rental confirmation email, and the guest’s details.",
    checkinFormNo: "Enter the reservation number from your rental confirmation email, plus the guest’s name and email.",
    checkinRepNo: "Rental reservation number",
    checkinExtraTitle: "Combining several rental reservations into one shuttle",
    checkinExtraBody: "If family or friends made separate rental reservations and will use the shuttle at the same time and place, add the other reservation numbers.",
    checkinExtraNote: "Do not add people who are riding in the same rental car.",
    checkinExtraAdd: "+ Add another reservation number",
    checkinExtraMore: "+ Add another number",
    checkinExtraLabel: "Additional reservation number",
    checkinProceed: "Finish check-in and continue to the shuttle booking",
    checkinFinish: "Finish check-in",
    checkinConsent: "I have read the check-in notes and agree.",
    checkinBridge: "We provide a shuttle between Naha Airport or Akamine Station and the shop. Please use it if you need one.",
    checkinAsk: "Would you like to book a shuttle?",
    checkinNo: "I do not need a shuttle",
    checkinYes: "Book a shuttle",
    checkinNext: "Continue",
    checkinSave: "Save",
    checkinSaved: "Check-in without a shuttle is saved. Cancelling a shuttle does not undo this.",
    checkinDoneTitle: "Online check-in complete",
    checkinDoneLead: "Online check-in is complete.",
    procedureTitle: "Your procedure",
    guestName: "Guest name",
    checkinWord: "Check-in",
    checkinStateDone: "Complete",
    shuttleService: "Shuttle",
    shuttleUnused: "Not used",
    shuttleUnusedLead: "A shuttle is not being used.",
    shuttleAbout: "About the shuttle",
    shuttleLater: "You can request a shuttle later.",
    bookShuttle: "Book a shuttle",
    bookChoose: "Choose which shuttle to book.",
    bookPickup: "Book the pickup shuttle",
    bookReturn: "Book the return shuttle",
    checkinNotesLink: "Review the check-in notes",
    checkinMailOffer: "If you want a shuttle, use the next link while the booking period is open.",
    checkinMailNotes: "The check-in notes are on the next page.",
    checkinVersion: "Text version",
    checkinUrlUnknown: "The rental-terms URL is not in the supplied PDF text. This page does not say a store signature can be skipped.",
    resizeLead: "This is separate from cancelling a shuttle. It does not change the rental-car reservation.",
    resizeReview: "Review",
    resizeApply: "Save this change",
    resizePast: "This time has passed, so it cannot be changed.",
    resizeAction: "Change the group size",
    resizeIncrease: "After the deadline, more people or vehicles cannot be changed here. Please contact the shop.",
    resizeAlphard: "An other-vehicle arrangement cannot be changed here. Please contact the shop.",
    pastShuttle: "A shuttle time that has already passed cannot be changed.",
    staffReason: "After the deadline, a reason is required for a new or moved future shuttle.",
    newRepRequired: "Choose a new representative from the numbers that remain.",
    newRepContact: "Check the new representative's name, email, and phone.",
    resizeNumber: "That number is not on this booking.",
    resizeSlot: "There is not enough room for another vehicle. Nothing was saved.",
    vehicle1: "1 vehicle (up to 9 people)",
    vehicle2: "2 vehicles (9 people each)",
    pax: "Number of people, including children",
    luggage: "Number of large bags",
    luggageHint: "Very large or numerous bags may not fit. Describe them in the note if you have many or oversized bags.",
    shuttleDate: "Transfer date",
    dateFixed: "The transfer date is the rental start or return date. Another date cannot be selected.",
    pickTime: "Choose a time",
    returnTimeLabel: "Reserved time for the return transfer",
    pickupTimeLabel: "Pickup time",
    flightNo: "Arrival flight",
    flightDate: "Scheduled arrival date",
    flightTime: "Scheduled arrival time",
    flightHint: "The flight arrival and the pickup time are separate. Enter the arrival in Japan time.",
    timeNote: "The pickup time is not the flight arrival time. Allow time for baggage claim and entry procedures before you can reach the meeting point.",
    outsideHours: "Times outside 9:00–19:40 are not available in this form. Please ask the shop about other times.",
    noneLine: "No transfer. No date or time is needed.",
    laterLine: "Not booked yet. You can add it later.",
    tooFarTitle: "The return date is beyond the current booking period",
    tooFarBody: "You can book the rental-start transfer now and book the return later. Return bookings open on {opens}.",
    closedBody: "The deadline for this date has passed, so it cannot be booked here.",
    deadlineLine: "{side} deadline: {when}",
    deadlineClosed: "The selected transfer date is no longer open. Your entries are kept. For the transfer, please email Sample@example.jp.",
    processing: "Processing. Please stay on this page until the result is ready.",
    processingShort: "Processing",
    copyMail: "Copy address",
    copiedMail: "Copied",
    consultMail: "Contact",
    pastBody: "This date has passed, so it cannot be booked.",
    availSlot: "{n} open",
    availOne: "1 open",
    fullSlot: "Full",
    closedSlot: "Closed",
    confirmTitle: "Review your booking",
    confirmLead: "Please check the details, then confirm the booking.",
    submit: "Confirm this booking",
    submitNote: "The booking is confirmed as soon as you submit it. You do not need to wait for an email reply.",
    noticesTitle: "Shuttle booking notes",
    notice1: "Traffic may move the transfer earlier or later.",
    notice2: "The pickup time is separate from the flight arrival. Allow time for baggage claim and entry procedures.",
    notice3: "Transfers are available only on the rental start date and the rental return date.",
    notice4: "Times outside 9:00–19:40 are not offered in this form. Please ask the shop about other times.",
    noticeDeadline: "Bookings and changes are accepted until 20:00 on the day before each transfer.",
    notice5: "Depending on the situation, you may be asked to share the transfer with other guests.",
    notice6: "Very large or numerous bags may not fit. Describe them in the note.",
    notice7: "The booking is confirmed when you press the confirm button on the final review screen.",
    notice8: "To change a booking, cancel it and book again. The original time is not held and may no longer be available.",
    noticeLate: "If you are late, or if your flight is delayed, we generally cannot wait.",
    noticeLateHow: "For a lost voucher, a delay, a same-day change, or if you get lost, write to Sample@example.jp. This screen does not send mail. After 20:00 the day before, ask by email about a new booking or a same-day change.",
    noticeTaxi: "If we cannot provide the shuttle because the time is full, we may subsidize a taxi only for a direct ride between Naha Airport and the shop. The subsidy is 1,500 yen per reception number for one direction, or 3,000 yen per reception number when both directions qualify. Two numbers one way total 3,000 yen; two numbers both ways total 6,000 yen. Party size does not change the amount. Bring the receipt on the way to the shop. On the way to the airport, the shop refunds 1,500 yen for each covered reception number. No stops. You arrange the taxi. Akamine is not covered. A missed confirmed shuttle is at your own cost.",
    noticeTaxiLink: "Taxi information",
    notesTitle: "Before you book",
    shuttleFromHere: "From here, this is the shuttle booking",
    shuttleFromHereLead: "Online check-in is complete. From here, you book the shuttle between Naha Airport or Akamine Station and the shop. Please read the shuttle booking notes below.",
    shuttleConsent: "I have read the shuttle booking notes and agree.",
    shuttleNotesNext: "Continue to the shuttle booking",
    stepShuttleNotes: "Shuttle",
    notesLead: "Please read the notes. After you agree, you can continue to the form.",
    notesNext: "Continue to the form",
    agreedNote: "Your agreement to the notes is on record.",
    reviewNotes: "Read the notes",
    taxiGuideTitle: "Taxi information",
    taxiGuideBody: "If the requested shuttle time is full, a taxi subsidy applies only for a direct ride between Naha Airport and the shop.\n- Route: Naha Airport and the shop, direct only\n- Amount: 1,500 yen per reception number for one direction. 3,000 yen per reception number when both directions qualify. Two numbers, one direction: 3,000 yen total. Two numbers, both directions: 6,000 yen total. Party size does not change it.\n- To the shop: submit the taxi receipt\n- To the airport: 1,500 yen cashback at the shop for each covered reception number\n- No stops on the way\n- You arrange the taxi yourself\n- Any amount over 1,500 yen for that direction is yours\nAkamine is not covered. Missing a confirmed shuttle is at your own cost. This mock does not settle the subsidy.",
    guideBack: "Back to the notes",
    mailLate: "If you are late, or if your flight is delayed, we generally cannot wait. A taxi taken because you missed a confirmed shuttle is at your own cost. For a lost voucher, delay, same-day change, or if you get lost, write to Sample@example.jp.",
    consent: "I have read and agree to these notes",
    sidePickup: "Rental start",
    sideReturn: "Rental return",
    statusBooked: "Booked",
    statusNone: "No transfer",
    statusLater: "Not booked yet",
    statusCancelled: "Cancelled",
    statusWaiting: "Waitlist (shuttle not confirmed)",
    statusAlphard: "Other-vehicle shuttle arranged",
    statusTaxi: "Taxi guidance sent, still waiting",
    returnVisitTime: "The shuttle leaves at {time}. Please arrive at the shop by {arrive}, ten minutes earlier, so the return paperwork can be finished.",
    returnShopShuttle: "If you use the shuttle from the shop after returning the car",
    carLine: "Vehicle {n}",
    waitAction: "Join the waitlist",
    waitNote: "This shuttle is not confirmed yet. If a seat opens, it moves up automatically and we email you.",
    doneWaitMixed: "The waitlisted direction is not confirmed yet. A booked direction is already confirmed.",
    waitBoth: "Both the pickup and the return are waitlisted. Neither shuttle is confirmed yet. If a seat opens, it moves up automatically and we email you.",
    waitPickupFirm: "The pickup is waitlisted and is not confirmed yet. The return shuttle is confirmed. If a seat opens, it moves up automatically and we email you.",
    waitReturnFirm: "The pickup shuttle is confirmed. The return is waitlisted and is not confirmed yet. If a seat opens, it moves up automatically and we email you.",
    waitPickupNone: "The pickup waitlist was accepted. The pickup shuttle is not confirmed yet. No return shuttle is requested. If a seat opens, it moves up automatically and we email you.",
    waitReturnNone: "The return waitlist was accepted. The return shuttle is not confirmed yet. No pickup shuttle is requested. If a seat opens, it moves up automatically and we email you.",
    waitPickupLater: "The pickup waitlist was accepted. The pickup shuttle is not confirmed yet. The return is not booked yet. If a seat opens, it moves up automatically and we email you.",
    waitReturnLater: "The return waitlist was accepted. The return shuttle is not confirmed yet. The pickup is not booked yet. If a seat opens, it moves up automatically and we email you.",
    waitPickupOnly: "The pickup waitlist was accepted. The pickup shuttle is not confirmed yet. If a seat opens, it moves up automatically and we email you.",
    waitReturnOnly: "The return waitlist was accepted. The return shuttle is not confirmed yet. If a seat opens, it moves up automatically and we email you.",
    previewTitleWait: "Review the waitlist request",
    previewTitleMixed: "Review the shuttle booking and waitlist request",
    previewPickupNone: "The pickup time is full, so you are about to request the waitlist. The shuttle is not confirmed at this point. No return shuttle is requested. If a seat opens, it moves up automatically and we email you.",
    previewReturnNone: "The return time is full, so you are about to request the waitlist. The shuttle is not confirmed at this point. No pickup shuttle is requested. If a seat opens, it moves up automatically and we email you.",
    previewMixedPickup: "You are about to request the pickup waitlist and a regular return shuttle. The pickup is not confirmed by this request. If a seat opens, it moves up automatically and we email you.",
    previewMixedReturn: "You are about to request a regular pickup shuttle and the return waitlist. The return is not confirmed by this request. If a seat opens, it moves up automatically and we email you.",
    previewAddPickup: "The pickup time is full, so you are about to request the waitlist. The pickup is not confirmed at this point. The return shuttle is already confirmed. If a seat opens, it moves up automatically and we email you.",
    previewAddReturn: "The return time is full, so you are about to request the waitlist. The return is not confirmed at this point. The pickup shuttle is already confirmed. If a seat opens, it moves up automatically and we email you.",
    previewBoth: "You are about to request the waitlist for both the pickup and the return. Neither shuttle is confirmed at this point. If a seat opens, it moves up automatically and we email you.",
    previewPickupLater: "The pickup time is full, so you are about to request the waitlist. The pickup is not confirmed at this point. The return will be booked later, not in this request. If a seat opens, it moves up automatically and we email you.",
    previewReturnLater: "The return time is full, so you are about to request the waitlist. The return is not confirmed at this point. The pickup will be booked later, not in this request. If a seat opens, it moves up automatically and we email you.",
    previewPickupOnly: "The pickup time is full, so you are about to request the waitlist. The pickup is not confirmed at this point. If a seat opens, it moves up automatically and we email you.",
    previewReturnOnly: "The return time is full, so you are about to request the waitlist. The return is not confirmed at this point. If a seat opens, it moves up automatically and we email you.",
    previewBtnWait: "Request the waitlist with these details",
    previewBtnMixed: "Request the shuttle and the waitlist",
    previewBtnBoth: "Request the waitlist for both directions",
    doneNoneTitle: "Saved without a shuttle",
    doneNoneLead: "A shuttle booking is not complete. No pickup or return shuttle was requested.",
    doneLaterTitle: "The details were saved",
    doneLaterLead: "The shuttle booking is not complete yet. Book the remaining direction later.",
    resizeConsent: "The change was not saved because the new representative has not agreed. The previous consent record remains.",
    shuttleUseTitle: "About your shuttle",
    shuttleUseLead: "We will use the details from your online check-in.",
    editRegistered: "Edit the registered details",
    docMissing: "The agreed document cannot be retrieved",
    docMissingBody: "The saved document and language were not found. Another version or language is not shown in its place.",
    openPdf: "Open the PDF",
    dateInvalid: "Enter a real date.",
    numberTaken: "This reception number is already used by another application.",
    doneWaitTitle: "You are on the waitlist",
    doneWaitLead: "The shuttle is not confirmed yet. If a seat opens, it moves up automatically and we email you.",
    mapLink: "Open the map",
    photoPending: "The meeting-point photo is not available yet. Use the text and the map link.",
    people: "{n} people",
    luggageCount: "{n} large bags",
    vehicleCount: "{n} shuttle vehicle(s)",
    returnVisit: "For a return transfer, come to the shop first. The time shown is the reserved time for the return transfer.",
    flightLabel: "Arrival flight",
    arrivalWarn: "The scheduled arrival is later than the pickup time. Choose a time when you can reach the meeting point.",
    slotBanner: "There is not enough space, so the booking was not confirmed. Please choose another time. One direction will not be confirmed by itself.",
    doneTitle: "Your transfer is booked",
    doneLead: "We have accepted the following details.",
    mailOk: "A message has been prepared for your email address and the shop.",
    mailFail: "The booking is confirmed. The message could not be prepared.",
    viewBooking: "View this booking",
    viewMail: "View the message",
    newBooking: "Enter another booking",
    meetingTitle: "Meeting point",
    meetingAirport: "For both domestic and international flights, the meeting point is on the first floor of the domestic terminal at Naha Airport. You do not usually need to contact us after you land.",
    meetingAkamine: "Meeting point on the rental day (Akamine monorail station)\nLeave the south exit of Akamine Station and come to the meeting point below.\nhttps://maps.app.goo.gl/1HtRxMHYUZ1FvQtr7",
    guideAirportTitle: "Meeting point on the rental day (Naha Airport)",
    guidePdfLink: "Meeting-point guide (PDF)",
    guideFloor: "Domestic terminal, 1F",
    guideStep1: "Go outside through gate 1.",
    guideStep2: "Cross the road and turn right.",
    guideStep3: "Go straight.",
    guideStep4: "Continue to the far end.",
    guideStep5: "You have reached the meeting point. Please wait here for the shuttle. Show the driver your shuttle ticket number before you board.",
    guideVehicles: "The shuttle will be one of these three vehicles.",
    guideLateTitle: "Please be on time",
    guideLateBody: "Please be ready at the shuttle time so other guests are not affected.\nIf you are late, we generally cannot wait. Thank you for understanding.\nIf you miss the shuttle time, please take a taxi or similar transport yourself. You pay that fare.",
    guideAgainTitle: "If you want to request the shuttle again",
    guideAgainBody: "A new request is possible only when another time slot is open. Please ask by email.\nSame-day requests take time to confirm. Thank you for understanding.",
    guideTaxiTitle: "If you take a taxi to the shop",
    guideTaxiBody: "From Naha Airport to the shop: about 10 minutes.",
    guideTaxiLink: "Naha Airport taxi stand",
    guideAkamineTitle: "Meeting point on the rental day (Akamine monorail station)",
    guideAkamineBody: "Leave the south exit of Akamine Station and come to the meeting point below.",
    photoLabel: "Meeting point guide image",
    photoNote: "The guide image will appear here when it is available. You can also use the description above.",
    viewTitle: "Your booking",
    notFound: "No booking was found for this link.",
    cancelAction: "Cancel this transfer",
    bookAction: "Book this transfer",
    rebookAction: "Book again",
    cancelClosed: "The deadline has passed, so this transfer cannot be cancelled here. Please contact the shop.",
    cancelTitle: "Cancel a transfer",
    cancelLead: "Cancel the {side} transfer.",
    cancelWarn: "After you cancel, this time is not held. Your preferred time, including the current one, may no longer be available. To change it, cancel first and then book again.",
    cancelOther: "The other transfer, and the history, will remain.",
    cancelDo: "Cancel this transfer",
    cancelledTitle: "The transfer was cancelled",
    cancelledLead: "The {side} transfer was cancelled. The other booking remains.",
    backToBooking: "Back to the booking",
    addTitle: "Book a transfer",
    rebookTitle: "Book again",
    addLead: "Book the {side} transfer that was not reserved yet.",
    rebookLead: "Book the {side} transfer again. The previous time is not being held.",
    mailTitle: "Message",
    mailCustomer: "Message to you",
    mailShop: "Message to the shop",
    mailSent: "Prepared",
    mailFailed: "Not prepared. The booking remains.",
    staffFooter: "Staff screen",
    repShort: "Main",
    companionShort: "Additional",
    noneShort: "None",
    sameDayNote: "If the rental starts and ends on the same day, choosing the same time uses shuttle vehicles for both directions.",
    repRequired: "Enter the main reservation number.",
    nameRequired: "Enter the name.",
    emailRequired: "Enter an email address.",
    emailInvalid: "Check the email address.",
    phoneRequired: "Enter a phone number with a country code.",
    outRequired: "Enter the rental start date.",
    inRequired: "Enter the rental return date.",
    dateOrder: "The return date must be on or after the start date.",
    choiceRequired: "Choose whether you need a transfer.",
    placeRequired: "Choose a place.",
    vehiclesRequired: "Choose how many shuttle vehicles to use.",
    paxRequired: "Enter the number of people.",
    paxCap: "{vehicles} vehicle(s) can take up to {cap} people. Change the number of vehicles or the number of people.",
    luggageInvalid: "Enter the number of bags as a whole number from 0.",
    timeRequired: "Choose a time.",
    flightRequired: "Enter the arrival flight.",
    flightDateRequired: "Enter the scheduled arrival date.",
    flightTimeRequired: "Enter the scheduled arrival time.",
    windowPast: "This date has passed, so it cannot be booked.",
    windowClosed: "The deadline for this date has passed. Bookings close at 20:00 on the previous day.",
    windowTooFar: "This date is beyond the booking period. Bookings open on {opens}.",
    windowMissing: "Enter a date.",
    dupInternal: "The same reservation number was entered more than once.",
    dupExternal: "Reservation number {number} is already used for the {side} transfer. To add the other transfer, use the link in your confirmation message.",
    phoneInvalid: "Enter a phone number with 8 to 15 digits. Spaces and hyphens are fine.",
    flightAfterPickup: "The flight arrives after the pickup time. Choose a time when you can reach the meeting point.",
    sameDayOrder: "When the rental starts and ends on the same day, the return transfer must be later than the pickup.",
    pastRentalHint: "If you are booking only the return, a rental start date in the past can be selected.",
    addLangNote: "The additional notice uses the language selected on this screen.",
    consentRequired: "Please agree to the notes before confirming.",
    checkinRequired: "Complete the online check-in before booking a transfer.",
    checkinUsed: "This check-in already has a transfer registration. Open it from the completion message.",
    sideNotOpen: "This transfer cannot be booked in its current state.",
    nothingToCancel: "There is no transfer to cancel.",
    summaryError: "Please check the details."
  };

  var ZH = {
    reviewLink: "確認用設定",
    stepNotes: "注意事項",
    stepInfo: "填寫資料",
    stepWhen: "選擇時間",
    stepConfirm: "確認內容",
    stepDone: "完成",
    title: "機場接送預約",
    lead: "這是已預約租車的旅客，往返那霸機場或單軌赤嶺站與門市的接送預約。出發與歸還可以一起預約。",
    repNo: "代表受理編號",
    repHint: "請輸入租車預約通知上的受理編號。",
    repPh: "例：r0002ZA1QU",
    companions: "同行者的受理編號",
    companionsHint: "只有同行者一起搭乘接送時才需要新增。此欄與備註分開保存。",
    companionPh: "同行者的受理編號",
    addCompanion: "新增編號",
    remove: "刪除",
    name: "預約人姓名",
    nameHint: "請輸入與租車預約相同的姓名。",
    email: "電子郵件",
    emailHint: "通知會寄到代表的電子郵件。",
    phone: "電話（含國碼）",
    outDate: "租車取車日",
    inDate: "租車還車日",
    dateHint: "接送可預約至各接送日前一天20:00。",
    pickupSection: "取車時的接送",
    returnSection: "還車時的接送",
    choiceBook: "預約接送",
    choiceNone: "不需要接送",
    choiceLater: "稍後再預約",
    roundTripHint: "可以一次預約往返。只預約單程也可以。",
    note: "備註",
    noteHint: "如有大型行李或想告訴門市的事項，請填在這裡。",
    optional: "選填",
    required: "必填",
    nextWhen: "選擇時間",
    nextConfirm: "確認內容",
    back: "返回",
    editInput: "修改資料",
    editWhen: "修改時間",
    placePickup: "迎接地點",
    placeReturn: "送達地點",
    placeAirport: "那霸機場",
    placeAkamine: "單軌赤嶺站",
    vehicles: "接送車使用台數",
    vehiclesHint: "受理編號1件時為1至8人、1台。2件以上時，1至9人為1台，10至18人為2台。2台必須在同一時間都有空位才會確定。",
    carsJudged: "這個人數使用{n}台接送車。需要2台時，必須同一時間都有空位。",
    shuttleCar: "接送車{n}",
    paxConsult: "19人以上無法在此畫面確定，請聯絡門市。",
    paxSingle: "受理編號只有1件時，無法申請9人以上的接送。若有多筆租車，請追加同行者的受理編號。",
    paxSingleHint: "受理編號只有1件時，接送最多8人。",
    paxSingleResize: "受理編號變成1件時，接送最多8人。請確認人數。若需9人以上，請聯絡門市。",
    flightKind: "航班種類",
    flightKindRequired: "請選擇國內線或國際線。",
    flightDomestic: "國內線請選擇飛機預定抵達時刻以後的接送時間。",
    flightIntl: "國際線請選擇飛機預定抵達時刻60分鐘以後的接送時間。",
    flightIntlNote: "入境審查與領取行李可能需要時間。請以飛機預定抵達時刻後約90分鐘的餘裕選擇接送時間。",
    flightEmpty: "沒有符合條件的接送時間。請聯絡門市。",
    docVersion: "文件版本",
    docEffective: "適用日",
    docNoPdf: "此示意沒有同意文件的 PDF。上方內文與租賃條款連結，就是當時同意的內容。",
    flightCleared: "抵達時間或航班種類已變更，請重新選擇接送時間。",
    waitUnavailable: "無法選擇這個時間。請改選其他時間，或聯絡門市。",
    domestic: "國內線",
    international: "國際線",
    oneRentalNote: "受理編號只有1件時，接送最多8人。9人以上請追加同行者的受理編號。",
    checkinEntry: "線上報到・接送預約由此進入",
    checkinTitle: "線上報到",
    checkinFormYes: "請輸入租車預約確認郵件中的受理編號，以及預約人的資料。",
    checkinFormNo: "請輸入租車預約確認郵件中的受理編號，以及預約人的姓名與電子郵件。",
    checkinRepNo: "租車受理編號",
    checkinExtraTitle: "若要將多筆租車預約一起安排接送",
    checkinExtraBody: "若家人或朋友分別預約了租車，並要在相同時間與地點使用接送，請追加其他預約的受理編號。",
    checkinExtraNote: "乘坐同一輛租車的人不必追加。",
    checkinExtraAdd: "＋ 追加其他預約的受理編號",
    checkinExtraMore: "＋ 再追加受理編號",
    checkinExtraLabel: "追加的受理編號",
    checkinProceed: "完成報到並前往接送預約",
    checkinFinish: "完成報到",
    checkinConsent: "我已確認報到注意事項並同意。",
    checkinBridge: "我們提供那霸機場或單軌赤嶺站與門市之間的接送。如有需要，歡迎利用。",
    checkinAsk: "需要預約接送嗎？",
    checkinNo: "不需要接送",
    checkinYes: "預約接送",
    checkinNext: "前往必要資訊",
    checkinSave: "儲存",
    checkinSaved: "已儲存不使用接送的報到。取消接送不會清除這項完成記錄。",
    checkinDoneTitle: "線上報到完成",
    checkinDoneLead: "線上報到已完成。",
    procedureTitle: "手續內容",
    guestName: "預約人姓名",
    checkinWord: "報到",
    checkinStateDone: "完成",
    shuttleService: "接送服務",
    shuttleUnused: "不使用",
    shuttleUnusedLead: "未使用接送。",
    shuttleAbout: "關於接送服務",
    shuttleLater: "若需要接送，可以稍後再申請。",
    bookShuttle: "預約接送",
    bookChoose: "請選擇要預約的接送。",
    bookPickup: "預約取車時的接送",
    bookReturn: "預約還車時的接送",
    checkinNotesLink: "確認報到時的注意事項",
    checkinMailOffer: "若需要接送，請在受理期限內使用下一個連結申請。",
    checkinMailNotes: "報到時的注意事項可在下一頁確認。",
    checkinVersion: "文面版本",
    checkinUrlUnknown: "提供的PDF文字中沒有租車契約條款的網址。本頁不會寫成可以省略店內簽名。",
    resizeLead: "這與取消接送是不同的操作。不會變更租車預約本身。",
    resizeReview: "確認",
    resizeApply: "以此內容變更",
    resizePast: "時間已過，無法變更。",
    resizeAction: "變更團體人數",
    resizeIncrease: "截止後不能在此增加人數或台數，請聯絡門市。",
    resizeAlphard: "已安排其他車輛的接送不能在此變更，請聯絡門市。",
    pastShuttle: "已過接送時間的內容不能變更。",
    staffReason: "截止後的登錄或改時間需要填寫內部理由。",
    newRepRequired: "請從剩下的受理編號選擇新的代表。",
    newRepContact: "請確認新代表的姓名、電子郵件和電話。",
    resizeNumber: "這個受理編號不在這筆預約中。",
    resizeSlot: "沒有足夠空位可增加台數。尚未儲存。",
    vehicle1: "1台（最多9人）",
    vehicle2: "2台（每台最多9人）",
    pax: "乘車人數（含兒童）",
    luggage: "大型行李件數",
    luggageHint: "行李的大小或數量可能無法全部裝載。行李很大或很多時，請在備註說明。",
    shuttleDate: "接送日",
    dateFixed: "接送日與租車取車日或還車日相同，不能另選日期。",
    pickTime: "選擇時刻",
    returnTimeLabel: "還車接送的預約時刻",
    pickupTimeLabel: "迎接時刻",
    flightNo: "抵達航班",
    flightDate: "航班預定抵達日",
    flightTime: "航班預定抵達時間",
    flightHint: "航班抵達時間與迎接時刻是不同欄位。請以日本時間填寫。",
    timeNote: "迎接時刻不是飛機抵達時刻。請把領取行李與入境手續的時間也算進去，選擇您能到達集合地點的時刻。",
    outsideHours: "9:00至19:40以外不在一般預約範圍。其他時間請另外洽詢。",
    noneLine: "不需要接送，不必填寫時間。",
    laterLine: "尚未預約，可以稍後再訂。",
    tooFarTitle: "還車日超出目前可預約的期間",
    tooFarBody: "現在可以只預約取車時的接送，還車時請稍後再訂。還車接送開始受理日是 {opens}。",
    closedBody: "這個日期已過受理期限，無法在此預約。",
    deadlineLine: "{side}的受理截止：{when}",
    deadlineClosed: "所選接送日的受理已結束。輸入中的內容已保留。接送事宜請洽 Sample@example.jp。",
    processing: "處理中。請留在此頁面，直到受理結果出來。",
    processingShort: "處理中",
    copyMail: "複製地址",
    copiedMail: "已複製",
    consultMail: "聯絡信箱",
    pastBody: "這個日期已過，無法預約。",
    availSlot: "空位{n}台",
    availOne: "空位1台",
    fullSlot: "已滿",
    closedSlot: "停止受理",
    confirmTitle: "確認預約內容",
    confirmLead: "請確認內容後，完成預約。",
    submit: "以此內容確定預約",
    submitNote: "送出後預約立即成立，不必等待回信。",
    noticesTitle: "接送預約的注意事項",
    notice1: "因路況，接送時間可能提早或延後。",
    notice2: "迎接時刻與飛機抵達時刻不同。請把領取行李與入境手續的時間考慮進去。",
    notice3: "接送只限租車取車當日與還車當日。",
    notice4: "9:00至19:40以外不在一般預約範圍。其他時間請另外洽詢。",
    noticeDeadline: "預約與變更受理至各接送日前一天20:00。",
    notice5: "視情況而定，可能會請您與其他旅客共乘。",
    notice6: "行李的大小或數量可能無法全部裝載。行李很大或很多時，請在備註說明。",
    notice7: "預約會在最後的確認畫面按下確定後成立。",
    notice8: "若要變更，請先取消再重新預約。原時段不會保留，可能無法再選到同一個時刻。",
    noticeLate: "若錯過預約時刻，或飛機延誤，原則上無法等候。",
    noticeLateHow: "遺失、延遲、當天變更、迷路時請寄至 Sample@example.jp。此畫面不會寄信。前日20:00之後的重新預約或當天變更，請用這封信洽詢。",
    noticeTaxi: "希望的接送時間已滿而無法接送時，僅補助那霸機場與本店的直達計程車。每個受理號碼單程1,500日圓；取車與還車都符合時，每個受理號碼3,000日圓。兩個受理號碼單程合計3,000日圓，往返合計6,000日圓。與人數無關。赤嶺站不在範圍內。已確定的接送若遲到，費用自理。",
    noticeTaxiLink: "計程車利用說明",
    notesTitle: "預約之前",
    notesLead: "請先確認注意事項。同意後即可前往填寫。",
    shuttleFromHere: "這裡開始是接送預約",
    shuttleFromHereLead: "線上報到已完成。這裡開始預約那霸機場或單軌赤嶺站與門市之間的接送。請確認下方的接送預約注意事項。",
    shuttleConsent: "我已確認並同意接送預約的注意事項",
    shuttleNotesNext: "前往接送預約的填寫",
    stepShuttleNotes: "接送注意",
    notesNext: "前往填寫",
    agreedNote: "已確認您同意注意事項。",
    reviewNotes: "查看注意事項",
    taxiGuideTitle: "計程車利用說明",
    taxiGuideBody: "若希望的接送時間已滿而無法接送，僅補助那霸機場與本店之間的直達計程車。\n・區間：那霸機場 ⇄ 本店（僅限直達）\n・金額：每個受理號碼單程1,500日圓。取車與還車都符合時，每個受理號碼3,000日圓。兩個受理號碼單程合計3,000日圓，往返合計6,000日圓。與人數無關。\n・取車：請提出那霸機場到本店的收據\n・還車前往機場：符合的每個受理號碼於店頭退還1,500日圓\n・中途不得停留\n・計程車請自行安排\n・該方向超過1,500日圓的部分由客人負擔\n赤嶺站不在補助範圍。已確定的接送若遲到，費用自理。此試用畫面沒有計程車補助的結算功能。",
    guideBack: "返回注意事項",
    mailLate: "若錯過預約時刻或飛機延誤，原則上無法等候。已確定的接送若遲到，計程車費用自理。遺失、延遲、當天變更、迷路時請寄至 Sample@example.jp。",
    consent: "我已確認並同意注意事項",
    sidePickup: "取車時",
    sideReturn: "還車時",
    statusBooked: "已預約",
    statusNone: "不需要接送",
    statusLater: "尚未預約",
    statusCancelled: "已取消",
    statusWaiting: "候補（接送未確定）",
    statusAlphard: "已安排其他車輛接送",
    statusTaxi: "已發送計程車說明，仍在候補",
    returnVisitTime: "接送車於{time}出發。請於10分鐘前的{arrive}前到店，以便完成還車手續。",
    returnShopShuttle: "■還車後使用門市出發的接送時",
    carLine: "第{n}台",
    waitAction: "以候補申請",
    waitNote: "此接送尚未確定。若有空位會自動遞補，並以電子郵件通知。",
    doneWaitMixed: "候補的方向尚未確定。已預約的方向已經成立。",
    waitBoth: "取車與還車都已受理候補。兩段接送都尚未確定。若有空位會自動遞補，並以電子郵件通知。",
    waitPickupFirm: "已受理取車的候補。取車接送尚未確定。還車接送已確定。若有空位會自動遞補，並以電子郵件通知。",
    waitReturnFirm: "取車接送已確定。還車為候補，尚未確定。若有空位會自動遞補，並以電子郵件通知。",
    waitPickupNone: "已受理取車的候補。取車接送尚未確定。還車不需要接送。若有空位會自動遞補，並以電子郵件通知。",
    waitReturnNone: "已受理還車的候補。還車接送尚未確定。取車不需要接送。若有空位會自動遞補，並以電子郵件通知。",
    waitPickupLater: "已受理取車的候補。取車接送尚未確定。還車尚未預約。若有空位會自動遞補，並以電子郵件通知。",
    waitReturnLater: "已受理還車的候補。還車接送尚未確定。取車尚未預約。若有空位會自動遞補，並以電子郵件通知。",
    waitPickupOnly: "已受理取車的候補。取車接送尚未確定。若有空位會自動遞補，並以電子郵件通知。",
    waitReturnOnly: "已受理還車的候補。還車接送尚未確定。若有空位會自動遞補，並以電子郵件通知。",
    previewTitleWait: "確認候補申請內容",
    previewTitleMixed: "確認接送預約與候補申請",
    previewPickupNone: "取車時段已滿，將以候補申請。此時接送尚未確定。還車不需要接送。若有空位會自動遞補，並以電子郵件通知。",
    previewReturnNone: "還車時段已滿，將以候補申請。此時接送尚未確定。取車不需要接送。若有空位會自動遞補，並以電子郵件通知。",
    previewMixedPickup: "取車將以候補申請，還車將以一般接送申請。此次申請不會確定取車接送。若有空位會自動遞補，並以電子郵件通知。",
    previewMixedReturn: "取車將以一般接送申請，還車將以候補申請。此次申請不會確定還車接送。若有空位會自動遞補，並以電子郵件通知。",
    previewAddPickup: "取車時段已滿，將以候補申請。此時取車接送尚未確定。還車接送已經確定。若有空位會自動遞補，並以電子郵件通知。",
    previewAddReturn: "還車時段已滿，將以候補申請。此時還車接送尚未確定。取車接送已經確定。若有空位會自動遞補，並以電子郵件通知。",
    previewBoth: "取車與還車都將以候補申請。目前兩段接送都尚未確定。若有空位會自動遞補，並以電子郵件通知。",
    previewPickupLater: "取車時段已滿，將以候補申請。此時取車接送尚未確定。還車不在這次申請，稍後再預約。若有空位會自動遞補，並以電子郵件通知。",
    previewReturnLater: "還車時段已滿，將以候補申請。此時還車接送尚未確定。取車不在這次申請，稍後再預約。若有空位會自動遞補，並以電子郵件通知。",
    previewPickupOnly: "取車時段已滿，將以候補申請。此時取車接送尚未確定。若有空位會自動遞補，並以電子郵件通知。",
    previewReturnOnly: "還車時段已滿，將以候補申請。此時還車接送尚未確定。若有空位會自動遞補，並以電子郵件通知。",
    previewBtnWait: "以此內容申請候補",
    previewBtnMixed: "申請接送預約與候補",
    previewBtnBoth: "申請往返候補",
    doneNoneTitle: "已保存不使用接送的內容",
    doneNoneLead: "接送預約尚未完成。取車與還車都不需要接送。",
    doneLaterTitle: "已保存內容",
    doneLaterLead: "接送預約尚未完成。尚未預約的方向請稍後再申請。",
    resizeConsent: "尚未取得新代表人的同意，因此沒有儲存變更。先前的同意記錄仍保留。",
    shuttleUseTitle: "關於接送",
    shuttleUseLead: "將使用線上報到時登記的資料。",
    editRegistered: "修改已登記的資料",
    docMissing: "無法取得同意當時的文件",
    docMissingBody: "找不到已保存的文件與語言。不會改以其他版本或其他語言顯示。",
    openPdf: "開啟PDF",
    dateInvalid: "請輸入存在的日期。",
    numberTaken: "此受理號碼已被其他申請使用。",
    doneWaitTitle: "已受理候補",
    doneWaitLead: "此接送尚未確定。若有空位會自動遞補，並以電子郵件通知。",
    mapLink: "開啟地圖",
    photoPending: "集合地點的圖片尚未提供。請用文字和地圖連結確認。",
    people: "{n}人",
    luggageCount: "行李 {n}件",
    vehicleCount: "接送車 {n}台",
    returnVisit: "還車接送請先到門市。顯示的時刻是還車接送的預約時刻。",
    flightLabel: "抵達航班",
    arrivalWarn: "預定抵達時間晚於迎接時刻。請選擇您能到達集合地點的時刻。",
    slotBanner: "空位不足，預約尚未成立。請重新選擇時間。不會只成立單程。",
    doneTitle: "接送預約已完成",
    doneLead: "已受理以下內容。",
    mailOk: "已為您的電子郵件與門市準備通知。",
    mailFail: "預約已成立。通知未能準備。",
    viewBooking: "查看預約內容",
    viewMail: "查看通知內容",
    newBooking: "輸入另一筆預約",
    meetingTitle: "集合地點",
    meetingAirport: "國內線與國際線都在那霸機場國內線航廈1樓的指定集合地點。抵達後通常不需要再聯絡。",
    meetingAkamine: "【租車當天的接送集合地點(單軌赤嶺站)】\n請從單軌赤嶺站南口出來，前往以下集合地點。\nhttps://maps.app.goo.gl/1HtRxMHYUZ1FvQtr7",
    guideAirportTitle: "【租車當天的接送集合地點（那霸機場）】",
    guidePdfLink: "集合地點說明（PDF）",
    guideFloor: "國內線1樓",
    guideStep1: "請從⓵出口到外面。",
    guideStep2: "穿越馬路後向右前進。",
    guideStep3: "直直向前。",
    guideStep4: "請走到最裡面。",
    guideStep5: "已到達接送地點。請在這裡等候接送車。上車前請向司機出示「接送車票券號碼」。",
    guideVehicles: "接送會使用以下三台車其中一台。",
    guideLateTitle: "■ 請準時",
    guideLateBody: "為避免影響其他客人，請配合接送時間做好準備。\n即使您遲到，原則上無法等候，敬請見諒。\n若錯過接送時間，請自行搭乘計程車等，費用由您負擔。",
    guideAgainTitle: "■若希望再次申請接送",
    guideAgainBody: "只有其他時段有空位時才能再申請。請以電子郵件詢問。\n當天的申請需要時間確認，敬請見諒。",
    guideTaxiTitle: "■搭計程車到門市的客人",
    guideTaxiBody: "那霸機場到門市・所需時間：約10分鐘",
    guideTaxiLink: "那霸機場計程車乘車處",
    guideAkamineTitle: "【租車當天的接送集合地點(單軌赤嶺站)】",
    guideAkamineBody: "請從單軌赤嶺站南口出來，前往以下集合地點。",
    photoLabel: "集合地點案内圖",
    photoNote: "案内圖準備好後會顯示在這裡。您也可以依上方文字確認地點。",
    viewTitle: "預約內容",
    notFound: "這個連結找不到預約。",
    cancelAction: "取消這段接送",
    bookAction: "預約這段接送",
    rebookAction: "重新預約",
    cancelClosed: "已過受理期限，無法在此取消。請與門市聯絡。",
    cancelTitle: "取消接送",
    cancelLead: "要取消{side}的接送。",
    cancelWarn: "取消後不會保留這個時段。想要的時刻或目前的時刻可能無法再預約。變更請先取消，再重新預約。",
    cancelOther: "另一段接送與過去的紀錄會保留。",
    cancelDo: "取消這段接送",
    cancelledTitle: "已取消接送",
    cancelledLead: "已取消{side}的接送。另一段預約仍保留。",
    backToBooking: "回到預約內容",
    addTitle: "預約接送",
    rebookTitle: "重新預約",
    addLead: "預約尚未預訂的{side}接送。",
    rebookLead: "重新預約{side}的接送。先前的時段沒有保留。",
    mailTitle: "通知內容",
    mailCustomer: "給旅客的通知",
    mailShop: "給門市的通知",
    mailSent: "已準備",
    mailFailed: "未能準備。預約仍保留。",
    staffFooter: "工作人員畫面",
    repShort: "代表",
    companionShort: "同行",
    noneShort: "無",
    sameDayNote: "若取車日與還車日相同，選擇同一時刻會同時使用兩邊的接送車名額。",
    repRequired: "請輸入代表受理編號。",
    nameRequired: "請輸入預約人姓名。",
    emailRequired: "請輸入電子郵件。",
    emailInvalid: "請確認電子郵件格式。",
    phoneRequired: "請輸入含國碼的電話。",
    outRequired: "請輸入租車取車日。",
    inRequired: "請輸入租車還車日。",
    dateOrder: "還車日須與取車日相同或更晚。",
    choiceRequired: "請選擇是否需要接送。",
    placeRequired: "請選擇地點。",
    vehiclesRequired: "請選擇接送車台數。",
    paxRequired: "請輸入人數。",
    paxCap: "{vehicles}台的人數上限是{cap}人。請調整台數或人數。",
    luggageInvalid: "行李件數請輸入0以上的整數。",
    timeRequired: "請選擇時刻。",
    flightRequired: "請輸入抵達航班。",
    flightDateRequired: "請輸入預定抵達日。",
    flightTimeRequired: "請輸入預定抵達時間。",
    windowPast: "這個日期已過，無法預約。",
    windowClosed: "這個日期已過受理期限。受理至前一日20:00。",
    windowTooFar: "這個日期超出可預約期間。開始受理日是{opens}。",
    windowMissing: "請輸入日期。",
    dupInternal: "同一個受理編號重複輸入了。",
    dupExternal: "受理編號 {number} 已用於{side}的預約。若要追加另一程，請使用完成通知中的連結。",
    phoneInvalid: "電話號碼請輸入8至15位數字。可使用空格與連字號。",
    flightAfterPickup: "飛機抵達時間晚於接送時間。請選擇能抵達集合地點的時間。",
    sameDayOrder: "取車與還車在同一天時，還車接送時間須晚於取車接送。",
    pastRentalHint: "只預約還車時，可以選擇已經過去的取車日。",
    addLangNote: "追加通知會使用這個畫面所選的語言。",
    consentRequired: "需要同意注意事項才能確定。",
    checkinRequired: "請先完成線上入住，再預約接送。",
    checkinUsed: "此入住已有接送登記。請由完成通知中的連結確認。",
    sideNotOpen: "以目前的狀態無法預約這段接送。",
    nothingToCancel: "沒有可取消的接送。",
    summaryError: "請確認輸入內容。"
  };

  var KO = {
    reviewLink: "확인용 설정",
    stepNotes: "유의사항",
    stepInfo: "정보 입력",
    stepWhen: "시간 선택",
    stepConfirm: "내용 확인",
    stepDone: "완료",
    title: "공항 송영 예약",
    lead: "렌터카를 예약하신 고객을 위한, 나하공항 또는 모노레일 아카미네역과 매장 사이의 송영 예약입니다. 대여 시와 반납 시를 함께 예약할 수 있습니다.",
    repNo: "대표 접수번호",
    repHint: "렌터카 예약 안내에 적힌 접수번호를 입력하세요.",
    repPh: "예: r0002ZA1QU",
    companions: "동행하는 분의 접수번호",
    companionsHint: "함께 송영하는 분이 있을 때만 추가하세요. 비고와 따로 기록합니다.",
    companionPh: "동행 접수번호",
    addCompanion: "접수번호 추가",
    remove: "삭제",
    name: "예약자 이름",
    nameHint: "렌터카 예약과 같은 이름을 입력하세요.",
    email: "이메일 주소",
    emailHint: "안내는 대표자의 이메일로 보냅니다.",
    phone: "전화번호(국가번호 포함)",
    outDate: "렌터카 대여일",
    inDate: "렌터카 반납일",
    dateHint: "송영은 각 이용일 전날 20:00까지 예약할 수 있습니다.",
    pickupSection: "대여 시 송영",
    returnSection: "반납 시 송영",
    choiceBook: "송영 예약",
    choiceNone: "송영 불필요",
    choiceLater: "나중에 예약",
    roundTripHint: "대여와 반납을 함께 예약할 수 있습니다. 한쪽만 예약할 수도 있습니다.",
    note: "비고",
    noteHint: "짐의 크기나 매장에 전할 내용이 있으면 입력하세요.",
    optional: "선택",
    required: "필수",
    nextWhen: "시간 선택",
    nextConfirm: "내용 확인",
    back: "뒤로",
    editInput: "입력 내용 수정",
    editWhen: "시간 수정",
    placePickup: "마중 장소",
    placeReturn: "도착지",
    placeAirport: "나하공항",
    placeAkamine: "모노레일 아카미네역",
    vehicles: "송영차 이용 대수",
    vehiclesHint: "접수번호 1건은 1–8명, 1대입니다. 2건 이상은 1–9명이 1대, 10–18명이 2대입니다. 2대는 같은 시각에 둘 다 비어야 확정됩니다.",
    carsJudged: "이 인원은 송영차 {n}대입니다. 2대가 필요하면 같은 시각에 둘 다 비어야 합니다.",
    shuttleCar: "송영차{n}",
    paxConsult: "19명 이상은 이 화면에서 확정할 수 없습니다. 매장에 문의해 주세요.",
    paxSingle: "접수번호가 1건이면 9명 이상의 송영은 신청할 수 없습니다. 렌터카가 여러 대이면 동행 접수번호를 추가해 주세요.",
    paxSingleHint: "접수번호가 1건이면 송영은 최대 8명까지입니다.",
    paxSingleResize: "접수번호가 1건이 되면 송영은 최대 8명입니다. 인원을 확인해 주세요. 9명 이상을 원하시면 매장에 문의해 주세요.",
    flightKind: "항공편 종류",
    flightKindRequired: "국내선 또는 국제선을 선택해 주세요.",
    flightDomestic: "국내선은 비행기 도착 예정 시각 이후의 송영 시각을 선택해 주세요.",
    flightIntl: "국제선은 비행기 도착 예정 시각에서 60분 이후의 송영 시각을 선택해 주세요.",
    flightIntlNote: "입국 심사와 수하물 수령에 시간이 걸릴 수 있습니다. 비행기 도착 예정 시각에서 약 90분의 여유를 두고 송영 시각을 선택해 주세요.",
    flightEmpty: "조건에 맞는 송영 시각이 없습니다. 매장에 문의해 주세요.",
    docVersion: "문서 버전",
    docEffective: "적용일",
    docNoPdf: "이 목업에는 동의 문서 PDF가 없습니다. 위 문안과 대여약관 링크가 동의 당시의 내용입니다.",
    flightCleared: "도착 예정 또는 항공편 종류가 바뀌어 송영 시각을 다시 선택해 주세요.",
    waitUnavailable: "이 시각은 선택할 수 없습니다. 다른 시각을 선택하거나 매장에 문의해 주세요.",
    domestic: "국내선",
    international: "국제선",
    oneRentalNote: "접수번호가 1건이면 송영은 최대 8명입니다. 9명 이상은 동행 접수번호를 추가해 주세요.",
    checkinEntry: "온라인 체크인・송영 예약",
    checkinTitle: "온라인 체크인",
    checkinFormYes: "렌터카 예약 확인 메일에 적힌 접수번호와 예약자 정보를 입력해 주세요.",
    checkinFormNo: "렌터카 예약 확인 메일에 적힌 접수번호와 예약자 이름, 이메일을 입력해 주세요.",
    checkinRepNo: "렌터카 접수번호",
    checkinExtraTitle: "여러 렌터카 예약을 함께 송영 예약하는 분께",
    checkinExtraBody: "가족이나 친구 등 따로 렌터카를 예약하신 분과 같은 일시·장소에서 송영을 이용하실 때는, 다른 예약의 접수번호를 추가해 주세요.",
    checkinExtraNote: "같은 렌터카에 타시는 분의 추가는 필요 없습니다.",
    checkinExtraAdd: "+ 다른 예약의 접수번호 추가",
    checkinExtraMore: "+ 접수번호를 더 추가",
    checkinExtraLabel: "추가 접수번호",
    checkinProceed: "체크인을 완료하고 송영 예약으로 진행",
    checkinFinish: "체크인 완료",
    checkinConsent: "체크인 안내를 확인하고 동의합니다.",
    checkinBridge: "나하공항 또는 모노레일 아카미네역과 매장 사이를 송영합니다. 필요하시면 이용해 주세요.",
    checkinAsk: "송영 예약을 원하시나요?",
    checkinNo: "송영은 필요 없습니다",
    checkinYes: "송영을 예약합니다",
    checkinNext: "필요 정보로",
    checkinSave: "저장",
    checkinSaved: "송영 없이 체크인을 저장했습니다. 송영을 취소해도 이 완료는 지워지지 않습니다.",
    checkinDoneTitle: "온라인 체크인 완료",
    checkinDoneLead: "온라인 체크인이 완료되었습니다.",
    procedureTitle: "절차 내용",
    guestName: "예약자 이름",
    checkinWord: "체크인",
    checkinStateDone: "완료",
    shuttleService: "송영 서비스",
    shuttleUnused: "이용하지 않음",
    shuttleUnusedLead: "송영은 이용하지 않습니다.",
    shuttleAbout: "송영 서비스 안내",
    shuttleLater: "송영을 원하시면 나중에 신청할 수 있습니다.",
    bookShuttle: "송영 예약",
    bookChoose: "예약할 송영을 선택하세요.",
    bookPickup: "대여 시 송영 예약",
    bookReturn: "반납 시 송영 예약",
    checkinNotesLink: "체크인 시 주의사항 확인",
    checkinMailOffer: "송영을 원하시면 접수 기한 안에 다음 링크에서 신청할 수 있습니다.",
    checkinMailNotes: "체크인 시 주의사항은 다음 페이지에서 확인할 수 있습니다.",
    checkinVersion: "문구 버전",
    checkinUrlUnknown: "제공 PDF 문자에서는 대여약관 URL을 확인할 수 없습니다. 매장 서명을 생략할 수 있다고 안내하지 않습니다.",
    resizeLead: "송영 취소와는 별도입니다. 렌터카 예약 자체는 바꾸지 않습니다.",
    resizeReview: "확인",
    resizeApply: "이 내용으로 변경",
    resizePast: "시각이 지나 변경할 수 없습니다.",
    resizeAction: "단체 인원 변경",
    resizeIncrease: "마감 후에는 인원이나 대수를 늘릴 수 없습니다. 매장에 문의해 주세요.",
    resizeAlphard: "다른 차량으로 배차된 송영은 이 화면에서 바꿀 수 없습니다.",
    pastShuttle: "송영 시각이 지난 내용은 변경할 수 없습니다.",
    staffReason: "마감 후 등록이나 시각 변경에는 내부용 이유가 필요합니다.",
    newRepRequired: "남는 접수번호에서 새 대표를 선택해 주세요.",
    newRepContact: "새 대표의 이름, 메일, 전화를 확인해 주세요.",
    resizeNumber: "선택한 접수번호가 이 예약에 없습니다.",
    resizeSlot: "대수를 늘릴 빈자리가 없습니다. 저장하지 않았습니다.",
    vehicle1: "1대(정원 9명)",
    vehicle2: "2대(1대당 정원 9명)",
    pax: "이용 인원(어린이 포함)",
    luggage: "큰 짐 개수",
    luggageHint: "짐의 크기나 양에 따라 모두 싣지 못할 수 있습니다. 짐이 크거나 많으면 비고에 적어 주세요.",
    shuttleDate: "송영일",
    dateFixed: "송영일은 렌터카 대여일 또는 반납일과 같습니다. 다른 날은 선택할 수 없습니다.",
    pickTime: "시각 선택",
    returnTimeLabel: "반납 송영의 예약 시각",
    pickupTimeLabel: "마중 시각",
    flightNo: "도착 편명",
    flightDate: "비행기 도착 예정일",
    flightTime: "비행기 도착 예정 시각",
    flightHint: "도착 예정 시각과 마중 시각은 별도 항목입니다. 일본 시간으로 입력하세요.",
    timeNote: "마중 시각은 비행기 도착 시각이 아닙니다. 수하물 찾기와 입국 절차 시간을 고려해, 집합 장소에 도착할 수 있는 시각을 선택하세요.",
    outsideHours: "9:00–19:40 이외는 일반 예약 대상이 아닙니다. 영업시간 외는 별도로 문의해 주세요.",
    noneLine: "송영이 필요하지 않습니다. 일시를 입력하지 않습니다.",
    laterLine: "아직 예약하지 않았습니다. 나중에 예약할 수 있습니다.",
    tooFarTitle: "반납일이 현재 예약할 수 있는 기간보다 뒤입니다",
    tooFarBody: "대여 시만 예약하고, 반납 시는 나중에 예약할 수 있습니다. 반납 예약 접수 시작일은 {opens}입니다.",
    closedBody: "이 날짜는 접수 기한이 지나 이 화면에서 예약할 수 없습니다.",
    deadlineLine: "{side} 접수 마감: {when}",
    deadlineClosed: "선택하신 송영일의 접수가 마감되었습니다. 입력 중인 내용은 그대로 두었습니다. 송영은 Sample@example.jp 로 문의해 주세요.",
    processing: "처리 중입니다. 접수 결과가 나올 때까지 이 화면에서 기다려 주세요.",
    processingShort: "처리 중",
    copyMail: "주소 복사",
    copiedMail: "복사했습니다",
    consultMail: "문의 주소",
    pastBody: "이 날짜는 이미 지나 예약할 수 없습니다.",
    availSlot: "빈자리 {n}대",
    availOne: "빈자리 1대",
    fullSlot: "만석",
    closedSlot: "접수 중지",
    confirmTitle: "예약 내용 확인",
    confirmLead: "내용을 확인한 뒤 예약을 확정하세요.",
    submit: "이 내용으로 예약 확정",
    submitNote: "확정하면 그 자리에서 예약이 성립합니다. 메일 회신을 기다리지 않으셔도 됩니다.",
    noticesTitle: "송영 예약 유의사항",
    notice1: "도로 상황에 따라 송영 시각이 앞당겨지거나 늦어질 수 있습니다.",
    notice2: "마중 시각은 비행기 도착 시각과 다릅니다. 수하물 찾기와 입국 절차 시간도 고려하세요.",
    notice3: "송영은 렌터카 대여 당일과 반납 당일만 가능합니다.",
    notice4: "9:00–19:40 이외는 일반 예약 대상이 아닙니다. 영업시간 외는 별도로 문의해 주세요.",
    noticeDeadline: "예약과 변경은 각 송영일 전날 20:00까지 받습니다.",
    notice5: "상황에 따라 다른 고객과 합승을 부탁드릴 수 있습니다.",
    notice6: "짐의 크기나 양에 따라 모두 싣지 못할 수 있습니다. 짐이 크거나 많으면 비고에 적어 주세요.",
    notice7: "예약은 마지막 확인 화면에서 확정 버튼을 누른 시점에 성립합니다.",
    notice8: "변경은 취소한 뒤 다시 예약하세요. 취소하면 원래 시간은 유지되지 않으며, 같은 시각을 다시 선택하지 못할 수 있습니다.",
    noticeLate: "예약 시각에 늦거나 비행기가 지연된 경우, 원칙적으로 기다리지 않습니다.",
    noticeLateHow: "분실, 지연, 당일 변경, 길을 잃은 경우는 Sample@example.jp 로 연락해 주세요. 이 화면은 메일을 보내지 않습니다. 전날 20:00 이후의 재예약이나 당일 변경은 메일로 문의해 주세요.",
    noticeTaxi: "원하시는 송영 시간이 만석이면 나하공항과 매장 사이 직행 택시에 한해 보조합니다. 접수번호마다 편도 1,500엔, 대여와 반납이 모두 대상이면 접수번호마다 3,000엔입니다. 접수번호 2건의 편도는 합계 3,000엔, 왕복은 합계 6,000엔입니다. 인원과 무관합니다. 아카미네역은 대상이 아니고, 확정된 송영에 늦은 경우는 본인 부담입니다.",
    noticeTaxiLink: "택시 이용 안내",
    notesTitle: "예약 전에",
    notesLead: "유의사항을 확인해 주세요. 동의하시면 입력으로 이동합니다.",
    shuttleFromHere: "여기서부터는 송영 예약입니다",
    shuttleFromHereLead: "온라인 체크인이 완료되었습니다. 여기서부터는 나하공항 또는 모노레일 아카미네역과 매장 사이의 송영을 예약합니다. 아래의 송영 예약 유의사항을 확인해 주세요.",
    shuttleConsent: "송영 예약 유의사항을 확인하고 동의합니다",
    shuttleNotesNext: "송영 예약 입력으로",
    stepShuttleNotes: "송영 주의",
    notesNext: "입력으로 이동",
    agreedNote: "유의사항 동의를 확인했습니다.",
    reviewNotes: "유의사항 보기",
    taxiGuideTitle: "택시 이용 안내",
    taxiGuideBody: "원하시는 송영 시간이 만석이면, 나하공항과 매장 사이의 직행 택시에 한해 보조합니다.\n- 구간: 나하공항 ⇄ 매장(직행만)\n- 금액: 접수번호마다 편도 1,500엔. 대여와 반납이 모두 대상이면 접수번호마다 3,000엔. 접수번호 2건의 편도는 합계 3,000엔, 왕복은 합계 6,000엔. 인원과 무관\n- 대여: 나하공항에서 매장까지의 영수증을 제출\n- 반납 후 공항행: 대상 접수번호마다 매장에서 1,500엔 캐시백\n- 중간 정차 없음\n- 택시는 직접 이용\n- 해당 방향에서 1,500엔을 넘는 금액은 본인 부담\n아카미네역은 대상이 아닙니다. 확정된 송영에 늦은 경우도 본인 부담입니다. 이 화면에는 택시 보조 정산 기능이 없습니다.",
    guideBack: "유의사항으로 돌아가기",
    mailLate: "예약 시각에 늦거나 비행기가 지연되면 원칙적으로 기다리지 않습니다. 확정된 송영에 늦어서 이용한 택시는 본인 부담입니다. 분실, 지연, 당일 변경, 길을 잃은 경우는 Sample@example.jp 로 연락해 주세요.",
    consent: "유의사항을 확인했으며 동의합니다",
    sidePickup: "대여 시",
    sideReturn: "반납 시",
    statusBooked: "예약됨",
    statusNone: "송영 불필요",
    statusLater: "미예약",
    statusCancelled: "취소됨",
    statusWaiting: "대기 (송영 미확정)",
    statusAlphard: "다른 차량 송영 배차 완료",
    statusTaxi: "택시 안내 완료, 대기 계속",
    returnVisitTime: "송영차는 {time}에 출발합니다. 반납 절차를 위해 10분 전인 {arrive}까지 매장에 와 주세요.",
    returnShopShuttle: "■반납 후 매장에서 송영을 이용하는 경우",
    carLine: "송영 {n}",
    waitAction: "대기 신청",
    waitNote: "이 송영은 아직 확정되지 않았습니다. 빈자리가 생기면 자동으로 올리고 이메일로 안내합니다.",
    doneWaitMixed: "대기한 방향은 아직 확정되지 않았습니다. 예약이 완료된 방향은 성립되어 있습니다.",
    waitBoth: "대여와 반납 모두 대기를 접수했습니다. 어느 쪽 송영도 아직 확정되지 않았습니다. 빈자리가 생기면 자동으로 올리고 이메일로 안내합니다.",
    waitPickupFirm: "대여 송영의 대기를 접수했습니다. 대여 송영은 아직 확정되지 않았습니다. 반납 송영은 확정되어 있습니다. 빈자리가 생기면 자동으로 올리고 이메일로 안내합니다.",
    waitReturnFirm: "대여 송영은 확정되어 있습니다. 반납은 대기이며 아직 확정되지 않았습니다. 빈자리가 생기면 자동으로 올리고 이메일로 안내합니다.",
    waitPickupNone: "대여 송영의 대기를 접수했습니다. 대여 송영은 아직 확정되지 않았습니다. 반납 송영은 필요하지 않습니다. 빈자리가 생기면 자동으로 올리고 이메일로 안내합니다.",
    waitReturnNone: "반납 송영의 대기를 접수했습니다. 반납 송영은 아직 확정되지 않았습니다. 대여 송영은 필요하지 않습니다. 빈자리가 생기면 자동으로 올리고 이메일로 안내합니다.",
    waitPickupLater: "대여 송영의 대기를 접수했습니다. 대여 송영은 아직 확정되지 않았습니다. 반납은 아직 예약하지 않았습니다. 빈자리가 생기면 자동으로 올리고 이메일로 안내합니다.",
    waitReturnLater: "반납 송영의 대기를 접수했습니다. 반납 송영은 아직 확정되지 않았습니다. 대여는 아직 예약하지 않았습니다. 빈자리가 생기면 자동으로 올리고 이메일로 안내합니다.",
    waitPickupOnly: "대여 송영의 대기를 접수했습니다. 대여 송영은 아직 확정되지 않았습니다. 빈자리가 생기면 자동으로 올리고 이메일로 안내합니다.",
    waitReturnOnly: "반납 송영의 대기를 접수했습니다. 반납 송영은 아직 확정되지 않았습니다. 빈자리가 생기면 자동으로 올리고 이메일로 안내합니다.",
    previewTitleWait: "대기 신청 내용 확인",
    previewTitleMixed: "송영 예약과 대기 신청 내용 확인",
    previewPickupNone: "대여 시간이 만석이어서 대기로 신청합니다. 이 시점에서는 송영이 확정되지 않습니다. 반납 송영은 필요하지 않습니다. 빈자리가 생기면 자동으로 올리고 이메일로 안내합니다.",
    previewReturnNone: "반납 시간이 만석이어서 대기로 신청합니다. 이 시점에서는 송영이 확정되지 않습니다. 대여 송영은 필요하지 않습니다. 빈자리가 생기면 자동으로 올리고 이메일로 안내합니다.",
    previewMixedPickup: "대여는 대기로, 반납은 일반 송영 예약으로 신청합니다. 이 신청으로 대여 송영은 확정되지 않습니다. 빈자리가 생기면 자동으로 올리고 이메일로 안내합니다.",
    previewMixedReturn: "대여는 일반 송영 예약으로, 반납은 대기로 신청합니다. 이 신청으로 반납 송영은 확정되지 않습니다. 빈자리가 생기면 자동으로 올리고 이메일로 안내합니다.",
    previewAddPickup: "대여 시간이 만석이어서 대기로 신청합니다. 이 시점에서는 대여 송영이 확정되지 않습니다. 반납 송영 예약은 이미 확정되어 있습니다. 빈자리가 생기면 자동으로 올리고 이메일로 안내합니다.",
    previewAddReturn: "반납 시간이 만석이어서 대기로 신청합니다. 이 시점에서는 반납 송영이 확정되지 않습니다. 대여 송영 예약은 이미 확정되어 있습니다. 빈자리가 생기면 자동으로 올리고 이메일로 안내합니다.",
    previewBoth: "대여와 반납 모두 대기로 신청합니다. 현재는 어느 쪽 송영도 확정되지 않습니다. 빈자리가 생기면 자동으로 올리고 이메일로 안내합니다.",
    previewPickupLater: "대여 시간이 만석이어서 대기로 신청합니다. 이 시점에서는 대여 송영이 확정되지 않습니다. 반납은 이번 신청에 포함하지 않고 나중에 예약합니다. 빈자리가 생기면 자동으로 올리고 이메일로 안내합니다.",
    previewReturnLater: "반납 시간이 만석이어서 대기로 신청합니다. 이 시점에서는 반납 송영이 확정되지 않습니다. 대여는 이번 신청에 포함하지 않고 나중에 예약합니다. 빈자리가 생기면 자동으로 올리고 이메일로 안내합니다.",
    previewPickupOnly: "대여 시간이 만석이어서 대기로 신청합니다. 이 시점에서는 대여 송영이 확정되지 않습니다. 빈자리가 생기면 자동으로 올리고 이메일로 안내합니다.",
    previewReturnOnly: "반납 시간이 만석이어서 대기로 신청합니다. 이 시점에서는 반납 송영이 확정되지 않습니다. 빈자리가 생기면 자동으로 올리고 이메일로 안내합니다.",
    previewBtnWait: "이 내용으로 대기를 신청",
    previewBtnMixed: "송영 예약과 대기를 신청",
    previewBtnBoth: "왕복 대기를 신청",
    doneNoneTitle: "송영을 이용하지 않는 내용을 저장했습니다",
    doneNoneLead: "송영 예약은 완료되지 않았습니다. 대여와 반납 모두 송영이 필요하지 않습니다.",
    doneLaterTitle: "내용을 저장했습니다",
    doneLaterLead: "송영 예약은 아직 완료되지 않았습니다. 예약하지 않은 방향은 나중에 신청해 주세요.",
    resizeConsent: "새 대표자의 동의가 없어 변경을 저장하지 않았습니다. 이전 동의 기록은 그대로입니다.",
    shuttleUseTitle: "송영 이용",
    shuttleUseLead: "온라인 체크인에서 등록한 정보를 사용합니다.",
    editRegistered: "등록 정보 수정",
    docMissing: "동의 당시의 문서를 가져올 수 없습니다",
    docMissingBody: "저장된 문서와 언어를 찾지 못했습니다. 다른 버전이나 다른 언어로 대신 표시하지 않습니다.",
    openPdf: "PDF 열기",
    dateInvalid: "존재하는 날짜를 입력하세요.",
    numberTaken: "이 접수번호는 다른 신청에서 사용 중입니다.",
    doneWaitTitle: "대기를 접수했습니다",
    doneWaitLead: "이 송영은 아직 확정되지 않았습니다. 빈자리가 생기면 자동으로 올리고 이메일로 안내합니다.",
    mapLink: "지도 열기",
    photoPending: "집합 장소 사진은 아직 없습니다. 글과 지도 링크로 확인해 주세요.",
    people: "{n}명",
    luggageCount: "짐 {n}개",
    vehicleCount: "송영차 {n}대",
    returnVisit: "반납 송영은 먼저 매장으로 오시기 바랍니다. 표시된 시각은 반납 송영의 예약 시각입니다.",
    flightLabel: "도착 항공편",
    arrivalWarn: "도착 예정 시각이 마중 시각보다 늦습니다. 집합 장소에 도착할 수 있는 시각을 선택하세요.",
    slotBanner: "빈자리가 부족해 예약이 확정되지 않았습니다. 시간을 다시 선택하세요. 한쪽만 확정되지 않습니다.",
    doneTitle: "송영 예약이 완료되었습니다",
    doneLead: "아래 내용으로 접수했습니다.",
    mailOk: "입력하신 이메일과 매장으로 안내를 준비했습니다.",
    mailFail: "예약은 성립했습니다. 안내를 준비하지 못했습니다.",
    viewBooking: "예약 내용 확인",
    viewMail: "안내 내용 보기",
    newBooking: "다른 예약 입력",
    meetingTitle: "집합 장소",
    meetingAirport: "국내선과 국제선 모두 나하공항 국내선 1층의 지정 집합 장소입니다. 도착 후 연락은 보통 필요 없습니다.",
    meetingAkamine: "【렌트 당일 송영차 집합 장소(모노레일 아카미네역)】\n모노레일 아카미네역 남쪽 출구로 나와 아래 집합 장소로 와 주세요.\nhttps://maps.app.goo.gl/1HtRxMHYUZ1FvQtr7",
    guideAirportTitle: "【렌트 당일 송영차 집합 장소(나하공항)】",
    guidePdfLink: "집합 장소 안내 (PDF)",
    guideFloor: "국내선 1층",
    guideStep1: "⓵게이트에서 밖으로 나와 주세요.",
    guideStep2: "도로를 건너 오른쪽으로 가 주세요.",
    guideStep3: "똑바로 갑니다.",
    guideStep4: "가장 안쪽까지 가 주세요.",
    guideStep5: "송영 장소에 도착했습니다. 여기서 송영차를 기다려 주세요. 승차 전에 기사에게 「송영차 티켓 번호」를 보여 주세요.",
    guideVehicles: "세 대 중 한 대로 송영합니다.",
    guideLateTitle: "■ 시간을 지켜 주세요",
    guideLateBody: "다른 고객에게 영향이 없도록 송영 시간에 맞춰 준비해 주세요.\n도착이 늦어도 원칙적으로 기다릴 수 없습니다. 미리 양해 부탁드립니다.\n송영 시간에 늦은 경우에는 택시 등을 직접 이용해 주세요. 비용은 고객 부담입니다.",
    guideAgainTitle: "■송영차를 다시 요청하는 경우",
    guideAgainBody: "다른 시간대에 빈자리가 있을 때만 가능합니다. 이메일로 문의해 주세요.\n당일 요청은 확인에 시간이 걸립니다. 미리 양해 부탁드립니다.",
    guideTaxiTitle: "■택시로 매장까지 오시는 분",
    guideTaxiBody: "나하공항에서 매장까지 ・소요 시간: 약 10분",
    guideTaxiLink: "나하공항 택시 승강장",
    guideAkamineTitle: "【렌트 당일 송영차 집합 장소(모노레일 아카미네역)】",
    guideAkamineBody: "모노레일 아카미네역 남쪽 출구로 나와 아래 집합 장소로 와 주세요.",
    photoLabel: "집합 장소 안내 이미지",
    photoNote: "안내 이미지가 준비되면 여기에 표시합니다. 위 글로도 장소를 확인할 수 있습니다.",
    viewTitle: "예약 내용",
    notFound: "이 링크에서 예약을 찾을 수 없습니다.",
    cancelAction: "이 송영 취소",
    bookAction: "이 송영 예약",
    rebookAction: "다시 예약",
    cancelClosed: "접수 기한이 지나 이 화면에서는 취소할 수 없습니다. 매장에 문의해 주세요.",
    cancelTitle: "송영 취소",
    cancelLead: "{side} 송영을 취소합니다.",
    cancelWarn: "취소하면 이 시간은 유지되지 않습니다. 원하는 시각이나 현재 시각을 다시 잡지 못할 수 있습니다. 변경은 취소한 뒤 다시 예약하세요.",
    cancelOther: "다른 쪽 송영과 그동안의 이력은 남습니다.",
    cancelDo: "이 송영을 취소",
    cancelledTitle: "송영을 취소했습니다",
    cancelledLead: "{side} 송영을 취소했습니다. 다른 쪽 예약은 남아 있습니다.",
    backToBooking: "예약 내용으로",
    addTitle: "송영 예약",
    rebookTitle: "다시 예약",
    addLead: "아직 예약하지 않은 {side} 송영을 예약합니다.",
    rebookLead: "{side} 송영을 다시 예약합니다. 이전 시간은 유지되지 않습니다.",
    mailTitle: "안내 내용",
    mailCustomer: "고객 안내",
    mailShop: "매장 안내",
    mailSent: "준비됨",
    mailFailed: "준비되지 않았습니다. 예약은 남아 있습니다.",
    staffFooter: "직원 화면",
    repShort: "대표",
    companionShort: "동행",
    noneShort: "없음",
    sameDayNote: "대여일과 반납일이 같으면, 같은 시각을 선택할 때 양쪽이 그 시각의 송영차를 사용합니다.",
    repRequired: "대표 접수번호를 입력하세요.",
    nameRequired: "예약자 이름을 입력하세요.",
    emailRequired: "이메일 주소를 입력하세요.",
    emailInvalid: "이메일 형식을 확인해 주세요.",
    phoneRequired: "국가번호가 포함된 전화번호를 입력하세요.",
    outRequired: "렌터카 대여일을 입력하세요.",
    inRequired: "렌터카 반납일을 입력하세요.",
    dateOrder: "반납일은 대여일 이후여야 합니다.",
    choiceRequired: "송영 필요 여부를 선택하세요.",
    placeRequired: "장소를 선택하세요.",
    vehiclesRequired: "송영차 이용 대수를 선택하세요.",
    paxRequired: "이용 인원을 입력하세요.",
    paxCap: "{vehicles}대의 정원은 {cap}명입니다. 대수를 바꾸거나 인원을 확인해 주세요.",
    luggageInvalid: "짐 개수는 0 이상의 정수로 입력하세요.",
    timeRequired: "시각을 선택하세요.",
    flightRequired: "도착 편명을 입력하세요.",
    flightDateRequired: "비행기 도착 예정일을 입력하세요.",
    flightTimeRequired: "비행기 도착 예정 시각을 입력하세요.",
    windowPast: "이 날짜는 이미 지나 예약할 수 없습니다.",
    windowClosed: "이 날짜는 접수 기한이 지났습니다. 전날 20:00까지 접수합니다.",
    windowTooFar: "이 날짜는 예약할 수 있는 기간보다 뒤입니다. 접수 시작일은 {opens}입니다.",
    windowMissing: "날짜를 입력하세요.",
    dupInternal: "같은 접수번호가 반복되었습니다.",
    dupExternal: "접수번호 {number}은(는) {side}에 이미 사용되었습니다. 다른 쪽 송영을 추가하려면 완료 안내의 링크를 사용해 주세요.",
    phoneInvalid: "전화번호는 숫자 8자리 이상 15자리 이하로 입력해 주세요. 공백과 하이픈은 사용할 수 있습니다.",
    flightAfterPickup: "비행기 도착이 픽업 시각보다 늦습니다. 집합 장소에 도착할 수 있는 시간을 선택해 주세요.",
    sameDayOrder: "대여일과 반납일이 같으면, 반납 송영 시각은 대여 송영보다 뒤로 해 주세요.",
    pastRentalHint: "반납만 예약하는 경우에는 이미 지난 대여일도 선택할 수 있습니다.",
    addLangNote: "추가 안내는 이 화면에서 선택한 언어로 만듭니다.",
    consentRequired: "유의사항에 동의해야 확정할 수 있습니다.",
    checkinRequired: "온라인 체크인을 완료한 뒤 송영을 예약해 주세요.",
    checkinUsed: "이 체크인에는 이미 송영 등록이 있습니다. 완료 안내의 링크에서 확인해 주세요.",
    sideNotOpen: "현재 상태에서는 이 송영을 예약할 수 없습니다.",
    nothingToCancel: "취소할 송영이 없습니다.",
    summaryError: "입력 내용을 확인해 주세요."
  };

  var TABLES = { ja: JA, en: EN, "zh-Hant": ZH, ko: KO };

  function apply(text, vars) {
    var out = text;
    if (!vars) return out;
    Object.keys(vars).forEach(function (key) {
      out = out.split("{" + key + "}").join(vars[key] == null ? "" : String(vars[key]));
    });
    return out;
  }

  function t(lang, key, vars) {
    var table = TABLES[lang] || JA;
    var text = table[key] || JA[key] || key;
    return apply(text, vars);
  }

  function formatYmd(lang, value) {
    if (!value) return "";
    var bits = value.split("-").map(Number);
    if (lang === "en") return bits[0] + "-" + bits[1] + "-" + bits[2];
    if (lang === "ko") return bits[0] + "년 " + bits[1] + "월 " + bits[2] + "일";
    return bits[0] + "年" + bits[1] + "月" + bits[2] + "日";
  }

  function weekday(lang, value) {
    var locale = { ja: "ja-JP", en: "en-US", "zh-Hant": "zh-TW", ko: "ko-KR" }[lang] || "ja-JP";
    return new Intl.DateTimeFormat(locale, { weekday: "short", timeZone: "Asia/Tokyo" }).format(new Date(value + "T12:00:00+09:00"));
  }

  function placeName(lang, place) {
    if (place === "airport") return t(lang, "placeAirport");
    if (place === "akamine") return t(lang, "placeAkamine");
    return "";
  }

  function minus10(time) {
    var bits = String(time || "").split(":");
    var hour = Number(bits[0]);
    var minute = Number(bits[1]);
    if (isNaN(hour) || isNaN(minute)) return "";
    var total = hour * 60 + minute - 10;
    if (total < 0) total = 0;
    var nextHour = Math.floor(total / 60);
    var nextMinute = total % 60;
    return (nextHour < 10 ? "0" : "") + nextHour + ":" + (nextMinute < 10 ? "0" : "") + nextMinute;
  }

  function statusName(lang, status, role) {
    if (status === "booked") return t(lang, "statusBooked");
    if (status === "not_needed") return t(lang, "statusNone");
    if (status === "later") return t(lang, "statusLater");
    if (status === "cancelled") return t(lang, "statusCancelled");
    if (status === "waiting") return t(lang, "statusWaiting");
    if (status === "alphard") return t(lang, "statusAlphard");
    if (status === "taxi_wait") return t(lang, "statusTaxi");
    return status || "";
  }

  function detailLines(lang, side, detail, index, role) {
    var lines = [t(lang, "carLine", { n: index + 1 }) + "：" + statusName(lang, detail.status, role)];
    if (detail.date && detail.time) lines.push(formatYmd(lang, detail.date) + " " + detail.time);
    if (detail.place) lines.push((side === "pickup" ? t(lang, "placePickup") : t(lang, "placeReturn")) + "：" + placeName(lang, detail.place));
    if (detail.pax != null) lines.push(t(lang, "people", { n: detail.pax }));
    if (detail.luggage != null) lines.push(t(lang, "luggageCount", { n: detail.luggage }));
    if (side === "return" && detail.time && detail.status !== "cancelled") lines.push(t(lang, "returnVisitTime", { time: detail.time, arrive: minus10(detail.time) }));
    if (detail.flightNo) lines.push(t(lang, "flightLabel") + "：" + detail.flightNo + " / " + formatYmd(lang, detail.flightDate) + " " + detail.flightTime);
    return lines;
  }

  function sideBlock(lang, booking, side, role) {
    var leg = booking.legs[side];
    var title = t(lang, side === "pickup" ? "sidePickup" : "sideReturn");
    var lines = ["■ " + title + "：" + statusName(lang, leg.status, role)];
    if (leg.details && leg.details.length) {
      var active = leg.details.filter(function (detail) { return detail.status !== "cancelled"; });
      var head = active[0] || leg.details[0];
      if (head.date && head.time) lines.push(formatYmd(lang, head.date) + " " + head.time);
      if (head.place) lines.push((side === "pickup" ? t(lang, "placePickup") : t(lang, "placeReturn")) + "：" + placeName(lang, head.place));
      var cars = active.map(function (detail) {
        return detail.carNo ? t(lang, "shuttleCar", { n: detail.carNo }) : statusName(lang, detail.status, role);
      });
      if (cars.length) lines.push(cars.join(" / "));
      if (leg.pax != null) lines.push(t(lang, "people", { n: leg.pax }));
      if (leg.luggage != null) lines.push(t(lang, "luggageCount", { n: leg.luggage }));
      if (side === "return" && head.time && head.status !== "cancelled") lines.push(t(lang, "returnVisitTime", { time: head.time, arrive: minus10(head.time) }));
      if (head.flightNo) lines.push(t(lang, "flightLabel") + "：" + head.flightNo + " / " + formatYmd(lang, head.flightDate) + " " + head.flightTime);
      return lines.join("\n");
    }
    if (leg.status === "booked" || (leg.status === "cancelled" && leg.time)) {
      if (leg.date && leg.time) lines.push(formatYmd(lang, leg.date) + " " + leg.time);
      if (leg.place) lines.push((side === "pickup" ? t(lang, "placePickup") : t(lang, "placeReturn")) + "：" + placeName(lang, leg.place));
      if (leg.vehicles) lines.push(t(lang, "vehicleCount", { n: leg.vehicles }));
      if (leg.pax != null) lines.push(t(lang, "people", { n: leg.pax }));
      if (leg.luggage != null) lines.push(t(lang, "luggageCount", { n: leg.luggage }));
      if (side === "return" && leg.time) lines.push(t(lang, "returnVisitTime", { time: leg.time, arrive: minus10(leg.time) }));
      if (leg.flightNo) lines.push(t(lang, "flightLabel") + "：" + leg.flightNo + " / " + formatYmd(lang, leg.flightDate) + " " + leg.flightTime);
    }
    return lines.join("\n");
  }

  function activePlaces(leg) {
    if (leg.details && leg.details.length) {
      return leg.details.filter(function (detail) {
        return detail.status === "booked" || detail.status === "alphard";
      }).map(function (detail) { return detail.place; });
    }
    return leg.status === "booked" ? [leg.place] : [];
  }

  function shuttlePlaces(leg) {
    var ok = ["booked", "alphard", "waiting", "taxi_wait"];
    if (leg && leg.details && leg.details.length) {
      return leg.details.filter(function (detail) {
        return ok.indexOf(detail.status) >= 0;
      }).map(function (detail) { return detail.place; });
    }
    return leg && ok.indexOf(leg.status) >= 0 ? [leg.place] : [];
  }

  function meetingLines(lang, booking) {
    var lines = [];
    var pickupPlaces = shuttlePlaces(booking.legs.pickup);
    var returnPlaces = activePlaces(booking.legs.return);
    if (pickupPlaces.indexOf("airport") >= 0) {
      lines.push(t(lang, "guideAirportTitle"));
      lines.push(t(lang, "meetingAirport"));
      lines.push(t(lang, "guidePdfLink"));
      lines.push("img/airport/airport-meeting-ja.pdf");
      lines.push(t(lang, "guideLateTitle"));
      lines.push(t(lang, "guideLateBody"));
      lines.push(t(lang, "guideAgainTitle"));
      lines.push(t(lang, "guideAgainBody"));
      lines.push(t(lang, "guideTaxiTitle"));
      lines.push(t(lang, "guideTaxiBody"));
      lines.push(t(lang, "guideTaxiLink"));
      lines.push("https://www.naha-airport.co.jp/access/taxi/");
    }
    if (pickupPlaces.indexOf("akamine") >= 0) lines.push("https://maps.app.goo.gl/1HtRxMHYUZ1FvQtr7");
    if (returnPlaces.length) {
      lines.push(t(lang, "returnShopShuttle"));
      var returnDetails = booking.legs.return.details || [];
      if (returnDetails.length) {
        returnDetails.forEach(function (detail) {
          if ((detail.status === "booked" || detail.status === "alphard") && detail.time) {
            lines.push(t(lang, "returnVisitTime", { time: detail.time, arrive: minus10(detail.time) }));
          }
        });
      } else if (booking.legs.return.time) {
        lines.push(t(lang, "returnVisitTime", { time: booking.legs.return.time, arrive: minus10(booking.legs.return.time) }));
      }
    }
    if (returnPlaces.indexOf("airport") >= 0) lines.push(t(lang, "placeReturn") + "：" + t(lang, "placeAirport"));
    if (returnPlaces.indexOf("akamine") >= 0) lines.push(t(lang, "placeReturn") + "：" + t(lang, "placeAkamine"));
    return lines.join("\n");
  }

  function eventLine(lang, booking, opts) {
    var side = opts.side === "pickup" ? t(lang, "sidePickup") : opts.side === "return" ? t(lang, "sideReturn") : "";
    if (opts.kind === "cancel") return lang === "en"
      ? "The " + side + " transfer was cancelled. The cancelled time is not held."
      : lang === "zh-Hant"
        ? "已取消" + side + "的接送。取消的時段不會保留。"
        : lang === "ko"
          ? side + " 송영을 취소했습니다. 취소한 시간은 유지되지 않습니다."
          : side + "の送迎を取り消しました。取り消した枠は保持されません。";
    if (opts.kind === "add") return lang === "en"
      ? "The " + side + " transfer is now booked."
      : lang === "zh-Hant"
        ? side + "的接送已預約。"
        : lang === "ko"
          ? side + " 송영을 예약했습니다."
          : side + "の送迎を予約しました。";
    if (opts.kind === "rebook") return lang === "en"
      ? "The " + side + " transfer was booked again. This is not the previous time."
      : lang === "zh-Hant"
        ? "已重新預約" + side + "的接送。這不是先前的時段。"
        : lang === "ko"
          ? side + " 송영을 다시 예약했습니다. 이전 시각과는 다릅니다."
          : side + "の送迎をあらためて予約しました。以前の時刻とは別の予約です。";
    if (opts.kind === "wait") return waitOutcome(lang, booking.legs.pickup.status, booking.legs.return.status);
    if (opts.kind === "promote") return lang === "en"
      ? "A seat opened, so this waitlist request is now a confirmed shuttle for the same time."
      : lang === "zh-Hant"
        ? "有空位，因此候補已改為同一時間的確定接送。"
        : lang === "ko"
          ? "빈자리가 생겨 같은 시각의 확정 송영으로 올렸습니다."
          : "空きができたため、同じ希望日時の通常送迎として確定しました。";
    if (opts.kind === "alphard") {
      if (opts.forShop) return "別車両での送迎を手配しました。通常のハイエース枠は使っていません。";
      return lang === "en"
        ? "An other-vehicle shuttle has been arranged."
        : lang === "zh-Hant"
          ? "已安排其他車輛接送。"
          : lang === "ko"
            ? "다른 차량으로 송영을 배차했습니다."
            : "別車両での送迎を手配しました。";
    }
    if (opts.kind === "taxi") return lang === "en"
      ? "It is after 20:00 the day before, so this is the taxi guidance. The waitlist continues."
      : lang === "zh-Hant"
        ? "已過前日20:00，因此寄出計程車說明。候補仍繼續。"
        : lang === "ko"
          ? "전날 20:00가 지나 택시 안내를 보냅니다. 대기는 계속됩니다."
          : "前日20:00を過ぎたため、タクシー利用案内をお送りします。キャンセル待ちは継続します。";
    if (opts.kind === "resize") return opts.note || (lang === "en" ? "The group size was changed." : "団体の人数を変更しました。");
    if (opts.kind === "checkin") return lang === "en"
      ? "Check-in is complete. A shuttle was not requested."
      : lang === "zh-Hant"
        ? "已完成報到。未申請接送。"
        : lang === "ko"
          ? "체크인이 완료되었습니다. 송영은 신청하지 않았습니다."
          : "チェックインが完了しました。送迎は申し込んでいません。";
    if (opts.kind === "staff") return lang === "en"
      ? "The shop updated this booking."
      : lang === "zh-Hant"
        ? "門市已更新這筆預約。"
        : lang === "ko"
          ? "매장에서 예약 내용을 변경했습니다."
          : "店舗で予約内容を変更しました。";
    return lang === "en"
      ? "The transfer booking is confirmed."
      : lang === "zh-Hant"
        ? "接送預約已確定。"
        : lang === "ko"
          ? "송영 예약이 확정되었습니다."
          : "送迎の予約が確定しました。";
  }

  function subjectFor(lang, opts) {
    var what = {
      confirm: { ja: "送迎予約の確定", en: "Transfer booked", "zh-Hant": "接送預約已確定", ko: "송영 예약 확정" },
      cancel: { ja: "送迎予約の取消", en: "Transfer cancelled", "zh-Hant": "接送預約取消", ko: "송영 예약 취소" },
      add: { ja: "送迎予約の追加", en: "Transfer added", "zh-Hant": "接送預約追加", ko: "송영 예약 추가" },
      rebook: { ja: "送迎の再予約", en: "Transfer booked again", "zh-Hant": "接送重新預約", ko: "송영 재예약" },
      staff: { ja: "送迎予約の変更", en: "Transfer updated", "zh-Hant": "接送預約變更", ko: "송영 예약 변경" },
      resize: { ja: "団体の人数変更", en: "Group size changed", "zh-Hant": "團體人數變更", ko: "단체 인원 변경" },
      checkin: { ja: "チェックイン完了", en: "Check-in complete", "zh-Hant": "報到完成", ko: "체크인 완료" },
      wait: { ja: "キャンセル待ちの受付", en: "Waitlist request", "zh-Hant": "候補受理", ko: "대기 접수" },
      promote: { ja: "キャンセル待ちの繰上げ", en: "Waitlist moved up", "zh-Hant": "候補遞補", ko: "대기 승격" },
      alphard: { ja: "別車両での送迎手配", en: "Other-vehicle shuttle", "zh-Hant": "其他車輛接送安排", ko: "다른 차량 송영 배차" },
      taxi: { ja: "タクシー利用の案内", en: "Taxi guidance", "zh-Hant": "計程車利用說明", ko: "택시 이용 안내" }
    }[opts.kind] || { ja: "送迎予約", en: "Transfer", "zh-Hant": "接送預約", ko: "송영 예약" };
    return "【オアシスレンタカー】" + (what[lang] || what.ja);
  }

  function checkinMail(booking, opts, role) {
    var lang = role === "shop" ? "ja" : (booking.lang || "ja");
    var lines = [];
    if (role === "shop") {
      lines.push("オアシスレンタカー 店舗用の案内");
      lines.push("");
      lines.push(eventLine("ja", booking, opts));
      lines.push(t("ja", "repNo") + "：" + booking.repNo);
      lines.push(t("ja", "guestName") + "：" + booking.name);
      lines.push("メール：" + booking.email);
      lines.push(t("ja", "shuttleService") + "：" + t("ja", "shuttleUnused"));
      lines.push("お客さまの確認リンク");
      lines.push("#/r/" + booking.token);
      lines.push("管理画面");
      lines.push("#/staff/booking/" + booking.id);
    } else {
      var greet = lang === "en" ? "Dear " + booking.name + "," : lang === "ko" ? booking.name + " 님" : booking.name + " 様";
      lines.push(greet);
      lines.push("");
      lines.push(eventLine(lang, booking, opts));
      lines.push("");
      lines.push(t(lang, "repNo") + "：" + booking.repNo);
      lines.push(t(lang, "guestName") + "：" + booking.name);
      lines.push(t(lang, "checkinWord") + "：" + t(lang, "checkinStateDone"));
      lines.push(t(lang, "shuttleService") + "：" + t(lang, "shuttleUnused"));
      lines.push("");
      lines.push(t(lang, "checkinMailOffer"));
      lines.push("#/r/" + booking.token);
      lines.push(t(lang, "checkinMailNotes"));
      lines.push("#/checkin");
    }
    return { subject: subjectFor(lang, opts), body: lines.join("\n") };
  }

  function waitOutcome(lang, pickupStatus, returnStatus) {
    function waiting(status) { return status === "waiting" || status === "taxi_wait"; }
    function firm(status) { return status === "booked" || status === "alphard"; }
    var key = "doneWaitLead";
    if (waiting(pickupStatus) && waiting(returnStatus)) key = "waitBoth";
    else if (waiting(pickupStatus) && firm(returnStatus)) key = "waitPickupFirm";
    else if (firm(pickupStatus) && waiting(returnStatus)) key = "waitReturnFirm";
    else if (waiting(pickupStatus) && returnStatus === "not_needed") key = "waitPickupNone";
    else if (pickupStatus === "not_needed" && waiting(returnStatus)) key = "waitReturnNone";
    else if (waiting(pickupStatus) && returnStatus === "later") key = "waitPickupLater";
    else if (pickupStatus === "later" && waiting(returnStatus)) key = "waitReturnLater";
    else if (waiting(pickupStatus)) key = "waitPickupOnly";
    else if (waiting(returnStatus)) key = "waitReturnOnly";
    return t(lang, key);
  }

  function waitPreview(lang, pickupStatus, returnStatus, mode) {
    function waiting(status) { return status === "waiting" || status === "taxi_wait"; }
    function firm(status) { return status === "booked" || status === "alphard"; }
    var pickWait = waiting(pickupStatus);
    var backWait = waiting(returnStatus);
    var leadKey = "previewPickupOnly";
    var buttonKey = "previewBtnWait";
    var titleKey = "previewTitleWait";
    if (pickWait && backWait) {
      leadKey = "previewBoth";
      buttonKey = "previewBtnBoth";
    } else if (pickWait && firm(returnStatus)) {
      leadKey = mode === "add" ? "previewAddPickup" : "previewMixedPickup";
      buttonKey = mode === "add" ? "previewBtnWait" : "previewBtnMixed";
      titleKey = "previewTitleMixed";
    } else if (backWait && firm(pickupStatus)) {
      leadKey = mode === "add" ? "previewAddReturn" : "previewMixedReturn";
      buttonKey = mode === "add" ? "previewBtnWait" : "previewBtnMixed";
      titleKey = "previewTitleMixed";
    } else if (pickWait && returnStatus === "not_needed") leadKey = "previewPickupNone";
    else if (backWait && pickupStatus === "not_needed") leadKey = "previewReturnNone";
    else if (pickWait && returnStatus === "later") leadKey = "previewPickupLater";
    else if (backWait && pickupStatus === "later") leadKey = "previewReturnLater";
    else if (backWait) leadKey = "previewReturnOnly";
    return { title: t(lang, titleKey), lead: t(lang, leadKey), button: t(lang, buttonKey) };
  }

  function checkinCompleteMail(record, doc) {
    var lang = record.lang || "ja";
    var when = "";
    if (global.OasisStore && record.consentAt && global.OasisStore.formatJstDisplay) when = global.OasisStore.formatJstDisplay(new Date(record.consentAt));
    var docPath = record.docId && record.textVersion ? "#/checkin/doc/" + record.docId + "/" + lang + "?ver=" + encodeURIComponent(record.textVersion) : "";
    var docUrl = docPath && global.OasisStore && global.OasisStore.publicPageUrl ? global.OasisStore.publicPageUrl(docPath) : docPath;
    var companions = (record.numbers || []).filter(function (no) { return no !== record.repNo; });
    var greet = lang === "en" ? "Dear " + record.name + "," : lang === "ko" ? record.name + " 님" : record.name + " 様";
    var lead = {
      ja: "オンラインチェックインが完了しました。このメールは送迎予約の完了通知ではありません。",
      en: "Your online check-in is complete. This message is not a transfer booking confirmation.",
      "zh-Hant": "線上入住已完成。這封郵件不是接送預約完成通知。",
      ko: "온라인 체크인이 완료되었습니다. 이 메일은 송영 예약 완료 안내가 아닙니다."
    };
    var subject = {
      ja: "【オアシスレンタカー】オンラインチェックイン完了のお知らせ",
      en: "[Oasis Rent a Car] Online check-in complete",
      "zh-Hant": "【綠洲租車】線上入住完成通知",
      ko: "[오아시스 렌터카] 온라인 체크인 완료 안내"
    };
    var lines = [
      greet,
      "",
      lead[lang] || lead.ja,
      "",
      (lang === "en" ? "Name: " : lang === "zh-Hant" ? "姓名：" : lang === "ko" ? "이름: " : "予約者氏名：") + record.name,
      (lang === "en" ? "Reception number: " : lang === "zh-Hant" ? "代表受理編號：" : lang === "ko" ? "대표 접수번호: " : "代表受付番号：") + record.repNo,
      (lang === "en" ? "Other reception numbers: " : lang === "zh-Hant" ? "同行受理編號：" : lang === "ko" ? "동행 접수번호: " : "同行受付番号：") + (companions.join("、") || (lang === "en" ? "None" : lang === "zh-Hant" ? "無" : lang === "ko" ? "없음" : "なし")),
      (lang === "en" ? "Rental start: " : lang === "zh-Hant" ? "取車日：" : lang === "ko" ? "대여일: " : "貸出日：") + (record.outDate || ""),
      (lang === "en" ? "Rental return: " : lang === "zh-Hant" ? "還車日：" : lang === "ko" ? "반납일: " : "返却日：") + (record.inDate || ""),
      (lang === "en" ? "Completed (Japan time): " : lang === "zh-Hant" ? "完成時間（日本時間）：" : lang === "ko" ? "완료 일시(일본 시간): " : "オンラインチェックイン完了日時：") + when,
      (lang === "en" ? "Agreed at (Japan time): " : lang === "zh-Hant" ? "同意時間（日本時間）：" : lang === "ko" ? "동의 일시(일본 시간): " : "同意日時：") + when,
      (lang === "en" ? "Document version: " : lang === "zh-Hant" ? "文件版本：" : lang === "ko" ? "문서 버전: " : "同意した文書のバージョン：") + (record.textVersion || (doc && doc.version) || ""),
      "",
      lang === "en" ? "This is a preview. No email is sent." : lang === "zh-Hant" ? "這是預覽，不會實際寄出。" : lang === "ko" ? "미리보기이며 실제로 발송하지 않습니다." : "これは送信プレビューです。実際には送信していません。",
      lang === "en" ? "The notes you agreed to:" : lang === "zh-Hant" ? "您同意的注意事項：" : lang === "ko" ? "동의하신 주의사항:" : "同意した注意事項：",
      docUrl || (lang === "en" ? "The agreed document could not be retrieved." : lang === "zh-Hant" ? "無法取得當時同意的文件。" : lang === "ko" ? "동의한 문서를 가져올 수 없습니다." : "同意した文書を取得できません。"),
      (doc && doc.termsUrl) || "https://oasis-rent.com/terms.html",
      "",
      lang === "en" ? "From: reservation@shuttle.oasis-rent.com" : "差出人：reservation@shuttle.oasis-rent.com",
      lang === "en" ? "Reply to: info@oasis-rent.com" : "問い合わせ先：info@oasis-rent.com"
    ];
    return { subject: subject[lang] || subject.ja, body: lines.join("\n") };
  }

  function buildMail(booking, opts, role) {
    if (opts && opts.kind === "checkin") return checkinMail(booking, opts, role);
    var lang = role === "shop" ? "ja" : (booking.lang || "ja");
    var companions = (booking.companionNos || []).filter(Boolean);
    var lines = [];
    if (role === "shop") {
      lines.push("オアシスレンタカー 店舗用の案内");
      lines.push("");
      lines.push(eventLine("ja", booking, Object.assign({ forShop: true }, opts)));
      lines.push("予約者：" + booking.name);
      lines.push("メール：" + booking.email);
      lines.push("電話：" + booking.phoneCc + " " + booking.phone);
      lines.push("表示言語：" + (booking.lang || "ja"));
    } else {
      var greet = lang === "en" ? "Dear " + booking.name + "," : lang === "ko" ? booking.name + " 님" : booking.name + " 様";
      lines.push(greet);
      lines.push("");
      lines.push(eventLine(lang, booking, opts));
    }
    lines.push("");
    lines.push(sideBlock(lang, booking, "pickup", role));
    lines.push("");
    lines.push(sideBlock(lang, booking, "return", role));
    lines.push("");
    lines.push(t(lang, "repNo") + "：" + booking.repNo);
    lines.push(t(lang, "companions") + "：" + (companions.length ? companions.join(", ") : t(lang, "noneShort")));
    if (booking.note) lines.push(t(lang, "note") + "：" + booking.note);
    var meet = meetingLines(lang, booking);
    if (meet) {
      lines.push("");
      lines.push(t(lang, "meetingTitle"));
      lines.push(meet);
    }
    lines.push("");
    lines.push(t(role === "shop" ? "ja" : lang, "mailLate"));
    if (opts.kind === "taxi" || opts.kind === "wait") {
      lines.push("");
      lines.push(t(role === "shop" ? "ja" : lang, "taxiGuideBody"));
    }
    lines.push("");
    if (role === "shop") {
      lines.push("当日は、予約の時刻に集合場所でお待ちします。");
      lines.push("お客さまの予約確認リンク");
      lines.push("#/r/" + booking.token);
      lines.push("管理画面");
      lines.push("#/staff/booking/" + booking.id);
    } else {
      var linkLead = lang === "en"
        ? "Use this private link to review, cancel, or add the other direction."
        : lang === "zh-Hant"
          ? "請用下面的專用連結確認、取消，或追加另一段接送。"
          : lang === "ko"
            ? "아래 전용 링크에서 확인, 취소, 다른 쪽 추가를 할 수 있습니다."
            : "予約の確認、取消、未予約側の追加は、次の専用リンクから行えます。";
      var dayLead = lang === "en"
        ? "On the day, please be at the meeting point by the reserved time. Traffic may move the time earlier or later."
        : lang === "zh-Hant"
          ? "當天請在預約時刻前到達集合地點。因路況，時間可能前後移動。"
          : lang === "ko"
            ? "당일은 예약 시각까지 집합 장소로 와 주세요. 도로 상황에 따라 시각이 달라질 수 있습니다."
            : "当日は、予約した時刻までに集合場所へお越しください。道路状況により、時刻が前後する場合があります。";
      lines.push(linkLead);
      lines.push("#/r/" + booking.token);
      lines.push(dayLead);
    }
    return { subject: subjectFor(lang, role === "shop" ? Object.assign({ forShop: true }, opts) : opts), body: lines.join("\n") };
  }

  global.OasisI18n = {
    t: t,
    formatYmd: formatYmd,
    weekday: weekday,
    placeName: placeName,
    statusName: statusName,
    buildMail: buildMail,
    checkinCompleteMail: checkinCompleteMail,
    waitOutcome: waitOutcome,
    waitPreview: waitPreview
  };
})(typeof globalThis !== "undefined" ? globalThis : window);

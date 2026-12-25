// The flow map: for each board, where its controls lead.
//
// A rule is [start of the control's text, action]. Add "@n" to the text for
// the n-th control that starts with it. An action is:
//   "board"                      open that board
//   { go, toast }                open a board, then show a note there
//   { toast, action }            a note in place, with an optional button
//   { press, unpress }           a toggle; the note is optional
//   { select }                   mark this control as the current one
//   { done, toast }              the control changes its label and rests
//   { swap, toast, back }        the control switches between two labels
//   { menu: [{ label, go, toast, checked }] }
// rows: [selector, board or [boards] or null to use the row's own link, kind]
// keys: a key and the start of the control it presses, or { radio }.
// subject: a decision on a signal other than the drawn one shows its name on
// the boards of that path, in place of the drawn name.
(function () {
  "use strict";

  // The signal queue and its two theme boards share their rules.
  function SIGNAL_LIST(extra) {
    var conf = {
      c: [
        ["رد کردن", "03-signal-reject"],
        ["ادغام", "03-signal-merge"],
        ["نمایش بیشتر", { toast: "سیگنال‌های بعدی زیر همین فهرست می‌آیند." }],
      ],
      list: "section[aria-label='فهرست'] a[href^='03-signal']",
      keys: { a: "پذیرفتن", r: "رد کردن", m: "ادغام" },
    };
    return Object.assign(conf, extra || {});
  }

  // An answer in the meaning check of «گیوه», 18 of 30 so far.
  function ANSWER(name) {
    return {
      toast: "پاسخ «" + name + "» ثبت شد؛ نمونه‌ی بعدی می‌آید.",
      action: {
        label: "پس از ۳۰ پاسخ: تأیید",
        go: "06-concept-approve-with-reason",
      },
    };
  }

  // Both report editor boards share the section list and the claim keys.
  function EDITOR(extra) {
    var sections = [
      "جلد",
      "خلاصه",
      "یافته‌ها",
      "جهت‌های طراحی",
      "فهرست پایش",
      "آن‌چه نتوانستیم ببینیم",
      "روش و منبع‌ها",
    ];
    var c = sections.map(function (name) {
      // The navigation has links with the same names; they come first.
      var nav = name === "جهت‌های طراحی" || name === "فهرست پایش";
      return [nav ? name + "@2" : name, { select: true }];
    });
    c = (extra.c || []).concat(c, [
      [
        "بررسی دوباره‌ی ادعاها",
        {
          toast:
            "بررسی دوباره‌ی ادعاها آغاز شد؛ پیشرفتش در «کارها» دیده می‌شود.",
        },
      ],
      [
        "پس از کامل شدن",
        {
          go: "11-report-publish",
          toast: "این‌جا همه‌ی ادعاها خوانده و پذیرفته شده‌اند.",
        },
      ],
    ]);
    return {
      c: c,
      altKeys: { y: "بله، همین را می‌گوید", n: "نه، بازنویسی شود" },
    };
  }

  window.TE_FLOWS = {
    subject: {
      base: "تعمیر نمایان",
      detail: ["03-signal", "03-signal-accepted", "03-signal-low-confidence"],
      keep: ["03-signal-reject", "03-signal-merge", "03-signal-accepted"],
      apply: [
        "03-signal",
        "03-signal-reject",
        "03-signal-merge",
        "03-signal-accepted",
      ],
    },

    menus: {
      switchers: {
        "ویرایش:": {
          choices: ["مد، فارسی", "نرم‌افزار، انگلیسی"],
          what: "ویرایش «{}»",
        },
        "فضای کاری:": {
          choices: ["برند نمونه", "استودیوی نمونه"],
          what: "فضای کاری «{}»",
        },
        راهبری: {
          choices: ["راهبری", "مد، فارسی", "نرم‌افزار، انگلیسی"],
          what: "نمای ویرایش «{}» برای راهبر",
        },
      },
      filters: {
        وضعیت: ["در انتظار", "پذیرفته", "رد شده", "ادغام‌شده"],
        حوزه: [
          "همه",
          "مد خیابانی",
          "صنایع دستی",
          "بازفروش و تعمیر",
          "موسیقی",
          "هنر و طراحی",
        ],
        منبع: [
          "همه",
          "شبکه‌ی الف",
          "شبکه‌ی ب",
          "ویکی‌پدیای فارسی",
          "مجله‌ی نمونه",
        ],
        جهت: ["همه", "افزایشی", "کاهشی"],
        اطمینان: ["همه", "زیاد", "متوسط", "کم"],
      },
      account: [
        { label: "فهرست کلیدها", go: "00-state-keys" },
        { label: "خروج", go: "01-sign-in" },
      ],
    },

    common: [
      [
        "دریافت PDF",
        {
          toast:
            "در محصول، PDF همین نسخه دریافت می‌شود؛ PDF در این وایرفریم‌ها کشیده نشده است.",
        },
      ],
      [
        "دیدن در منبع",
        { toast: "در محصول، صفحه‌ی منبع در برگه‌ی تازه باز می‌شود." },
      ],
    ],

    boards: {
      "00-state-conflict": {
        c: [
          [
            "نوشته‌ی من بماند",
            { go: "05-trend-editor", toast: "نوشته‌ی شما ماند و ذخیره شد." },
          ],
          [
            "نوشته‌ی پویا بماند",
            {
              go: "05-trend-editor",
              toast: "نوشته‌ی پویا جای نوشته‌ی شما را گرفت.",
            },
          ],
          [
            "ویرایش و ترکیب هر دو",
            { go: "05-trend-editor", toast: "هر دو نوشته برای ویرایش باز شد." },
          ],
        ],
      },
      "00-state-error": {
        c: [["دوباره تلاش کنید", "02-signals"]],
      },
      "00-state-unsaved": {
        c: [
          [
            "برگرداندن متن",
            { go: "05-trend-editor", toast: "متن ذخیره‌نشده برگشت." },
          ],
          [
            "دور انداختن",
            { go: "05-trend-editor", toast: "متن ذخیره‌نشده دور انداخته شد." },
          ],
        ],
      },
      "01-backup-codes": {
        c: [
          ["دریافت پرونده", { toast: "پرونده‌ی ده کد پشتیبان دریافت می‌شود." }],
        ],
      },

      "02-signals": SIGNAL_LIST(),
      "02-signals-dark": SIGNAL_LIST({
        theme: "dark",
        themeBoards: {
          light: "02-signals",
          dark: "02-signals-dark",
          hc: "02-signals-high-contrast",
        },
      }),
      "02-signals-high-contrast": SIGNAL_LIST({
        theme: "hc",
        themeBoards: {
          light: "02-signals",
          dark: "02-signals-dark",
          hc: "02-signals-high-contrast",
        },
      }),
      "02-signals-empty": {},

      "03-signal": {
        c: [
          ["ادغام", "03-signal-merge"],
          ["شبکه‌ی الف", { select: "نمودار سال برای «شبکه‌ی الف»" }],
          [
            "ویکی‌پدیای فارسی",
            { select: "نمودار سال برای «ویکی‌پدیای فارسی»" },
          ],
          ["شبکه‌ی ب", { select: "نمودار سال برای «شبکه‌ی ب»" }],
          [
            "۲۰ نمونه‌ی دیگر",
            {
              toast:
                "۲۰ نمونه‌ی دیگر، باز به ترتیب تصادفی، جای این‌ها را می‌گیرند.",
            },
          ],
          [
            "معنای نادرست",
            {
              press:
                "این نمونه معنای نادرست دارد؛ سنجش معنای مفهوم دوباره نگاه می‌شود.",
              unpress: "علامت معنای نادرست برداشته شد.",
            },
          ],
        ],
        keys: { a: "پذیرفتن", r: "رد کردن", m: "ادغام" },
      },
      "03-signal-accepted": {
        c: [
          ["پذیرفتن", { go: "02-signals", toast: "«سوزن‌دوزی» پذیرفته شد." }],
          ["رد کردن", "03-signal-reject"],
          ["ادغام", "03-signal-merge"],
        ],
        keys: { a: "پذیرفتن", r: "رد کردن", m: "ادغام" },
      },
      "03-signal-low-confidence": {
        c: [
          ["رد کردن", "03-signal-reject"],
          ["ادغام", "03-signal-merge"],
          ["شبکه‌ی الف", { select: "نمودار سال برای «شبکه‌ی الف»" }],
        ],
        keys: { r: "رد کردن", m: "ادغام" },
      },
      "03-signal-reject": {
        c: [
          [
            "رد کردن",
            { go: "03-signal-accepted", status: "«تعمیر نمایان» رد شد." },
          ],
        ],
        keys: {
          1: { radio: "input[name=reason]" },
          2: { radio: "input[name=reason]" },
          3: { radio: "input[name=reason]" },
          4: { radio: "input[name=reason]" },
          5: { radio: "input[name=reason]" },
          6: { radio: "input[name=reason]" },
          7: { radio: "input[name=reason]" },
          8: { radio: "input[name=reason]" },
        },
      },
      "03-signal-merge": {
        c: [
          [
            "ادغام با",
            {
              go: "03-signal-accepted",
              status: "«تعمیر نمایان» در «سوزن‌دوزی» ادغام شد.",
            },
          ],
        ],
      },

      "04-trends": {},
      "04-trends-empty": {},
      "04-trend-new": {
        c: [
          ["از سیگنال‌های پذیرفته‌شده", { select: true }],
          [
            "از یک مضمون آماده",
            {
              select:
                "در محصول، فهرست مضمون‌های آماده‌ی این ویرایش این‌جا می‌آید.",
            },
          ],
          [
            "پیشنهاد مضمون از این سیگنال‌ها",
            {
              toast:
                "مدل از سیگنال‌های انتخاب‌شده مضمون پیشنهاد می‌دهد؛ پیشنهادها «پیشنهادی» می‌مانند تا شما بپذیرید.",
            },
          ],
          [
            "برداشتن",
            {
              swap: "بازگرداندن",
              toast: "این مفهوم از فهرست برداشته شد.",
              back: "این مفهوم برگشت.",
            },
          ],
          [
            "افزودن مفهوم",
            {
              toast:
                "در محصول، این‌جا مفهومی از فهرست مفهوم‌های فعال انتخاب می‌شود.",
            },
          ],
        ],
      },
      "05-trend-editor": {
        c: [
          ["ذخیره", { toast: "ذخیره شد." }],
          [
            "جست‌وجوی شواهد مخالف",
            {
              toast:
                "جست‌وجوی شواهد مخالف آغاز شد. پس از پایان، «فعال کردن» در دسترس است.",
            },
          ],
          [
            "افزودن مفهوم",
            {
              toast:
                "در محصول، این‌جا مفهومی از فهرست مفهوم‌های فعال انتخاب می‌شود و نشان «بعداً افزوده شد» می‌گیرد.",
            },
          ],
          [
            "بردن به ستون «مخالف»",
            {
              swap: "بردن به ستون «موافق»",
              toast: "این شاهد به ستون «مخالف» رفت.",
              back: "این شاهد به ستون «موافق» برگشت.",
            },
          ],
          [
            "بردن به ستون «موافق»",
            {
              swap: "بردن به ستون «مخالف»",
              toast: "این شاهد به ستون «موافق» رفت.",
              back: "این شاهد به ستون «مخالف» برگشت.",
            },
          ],
        ],
      },

      "06-concepts": {},
      "06-concepts-active": {},
      "06-concepts-paused": {},
      "06-concept-check": {
        c: [
          ["معنای ما", ANSWER("معنای ما")],
          ["معنای دیگر", ANSWER("معنای دیگر")],
          ["مطمئن نیستم", ANSWER("مطمئن نیستم")],
          ["رد کردن", { go: "06-concepts", toast: "مفهوم «گیوه» رد شد." }],
          ["ادغام با مفهوم دیگر", "06-concept-merge"],
        ],
        keys: { 1: "معنای ما", 2: "معنای دیگر", 3: "مطمئن نیستم" },
      },
      "06-concept-check-complete": {
        c: [
          [
            "تأیید",
            {
              go: "06-concept-active",
              toast: "«چاپ دستی باتیک» تأیید شد و از امشب شمرده می‌شود.",
            },
          ],
          [
            "رد کردن",
            { go: "06-concepts", toast: "مفهوم «چاپ دستی باتیک» رد شد." },
          ],
        ],
      },
      "06-concept-approve-with-reason": {
        c: [
          ["تأیید", { go: "06-concepts", toast: "«گیوه» با دلیل تأیید شد." }],
        ],
      },
      "06-concept-active": {},
      "06-concept-edit-words": {
        c: [
          [
            "ذخیره‌ی واژه‌ها",
            {
              go: "06-concept-words-pending",
              toast: "تغییر واژه‌ها ذخیره شد و در انتظار شمارش دوباره است.",
            },
          ],
          [
            "حذف",
            {
              swap: "بازگرداندن",
              toast: "این واژه پس از شمارش دوباره حذف می‌شود.",
              back: "این واژه برگشت.",
            },
          ],
          [
            "بازگرداندن",
            {
              swap: "حذف",
              toast: "این واژه برگشت.",
              back: "این واژه پس از شمارش دوباره حذف می‌شود.",
            },
          ],
          [
            "افزودن",
            {
              toast:
                "واژه‌ی تازه با نشان «تازه» به فهرست می‌آید و سنجش معنای تازه می‌خواهد.",
            },
          ],
        ],
      },
      "06-concept-words-pending": {
        c: [
          [
            "لغو تغییر",
            {
              go: "06-concept-active",
              toast: "تغییر واژه‌ها لغو شد؛ نسخه‌ی ۱ می‌ماند.",
            },
          ],
        ],
      },
      "06-concept-pause": {
        c: [
          [
            "متوقف کردن",
            { go: "06-concept-paused", toast: "«چاپ دستی باتیک» متوقف شد." },
          ],
        ],
      },
      "06-concept-paused": {
        c: [
          [
            "از سر گرفتن",
            {
              go: "06-concept-active",
              toast:
                "«چاپ دستی باتیک» از سر گرفته شد؛ هفته‌های شمرده‌نشده، از هفته ۳۰ آذر، شمرده می‌شوند.",
            },
          ],
        ],
      },
      "06-concept-merge": {
        c: [
          [
            "ادغام با «چاپ قلمکار»",
            {
              go: "06-concepts-active",
              toast:
                "«چاپ دستی باتیک» در «چاپ قلمکار» ادغام شد؛ واژه‌هایش آن‌جا در انتظار شمارش دوباره‌اند.",
            },
          ],
        ],
      },

      "07-watch-early-signs": {},
      "07-watch-sudden-jumps": {},
      "08-sources": {},
      "08-sources-operator": {
        c: [
          [
            "همین حالا اجرا کن شبکه‌ی ب",
            {
              done: "در صف",
              toast: "گردآوری «شبکه‌ی ب» در صف کارها گذاشته شد.",
            },
          ],
          [
            "همین حالا اجرا کن مجله‌ی نمونه",
            {
              done: "در صف",
              toast: "گردآوری «مجله‌ی نمونه» در صف کارها گذاشته شد.",
            },
          ],
          [
            "همین حالا اجرا کن انجمن نمونه",
            {
              done: "در صف",
              toast: "گردآوری «انجمن نمونه» در صف کارها گذاشته شد.",
            },
          ],
          [
            "همین حالا اجرا کن سایت خبری نمونه",
            {
              done: "در صف",
              toast: "گردآوری «سایت خبری نمونه» در صف کارها گذاشته شد.",
            },
          ],
          [
            "همین حالا اجرا کن شبکه‌ی الف",
            {
              done: "در صف",
              toast: "گردآوری «شبکه‌ی الف» در صف کارها گذاشته شد.",
            },
          ],
        ],
      },

      "09-directions": {},
      "09-direction": {
        c: [
          ["ذخیره", { toast: "ذخیره شد." }],
          [
            "سیگنال: رنگ گردویی",
            {
              toast: "صفحه‌ی سیگنال «رنگ گردویی» کشیده نشده است.",
              action: { label: "دیدن نمونه‌ی صفحه‌ی سیگنال", go: "03-signal" },
            },
          ],
          [
            "استفاده",
            {
              done: "پیشنهادی",
              toast: "پیشنهاد مدل به ویژگی «پیشنهادی» شما تبدیل شد.",
            },
          ],
          [
            "کنار گذاشتن",
            { done: "کنار گذاشته شد", toast: "پیشنهاد مدل کنار گذاشته شد." },
          ],
          [
            "افزودن ویژگی",
            {
              toast: "در محصول، ردیف تازه‌ای برای ویژگی «پیشنهادی» باز می‌شود.",
            },
          ],
          [
            "ویرایش امتیازها",
            {
              toast:
                "در محصول، امتیازهای تحلیلگر همین‌جا، با دلیل هر کدام، ویرایش می‌شوند.",
            },
          ],
        ],
      },
      "09-direction-limits": {
        c: [
          [
            "سیگنال: نقش بته‌جقه",
            {
              toast: "صفحه‌ی سیگنال «نقش بته‌جقه» کشیده نشده است.",
              action: { label: "دیدن نمونه‌ی صفحه‌ی سیگنال", go: "03-signal" },
            },
          ],
        ],
      },

      "10-reports": {
        c: [
          ["خواندن@3", "12-report-trial"],
          [
            "خواندن@4",
            {
              toast: "نسخه‌ی ۲ گزارش مهر کشیده نشده است.",
              action: { label: "دیدن نمونه‌ی گزارش", go: "12-report" },
            },
          ],
          [
            "خواندن@5",
            {
              go: "12-report-withdrawn",
              toast:
                "نسخه‌ی ۱ گزارش مهر کشیده نشده است؛ این نمونه‌ی یک نسخه‌ی پس‌گرفته است.",
            },
          ],
        ],
      },
      "10-report-new": {},
      "10-report-building": {},
      "11-report-editor": EDITOR({
        c: [
          [
            "بله، همین را می‌گوید",
            {
              go: "11-report-claim-failed",
              toast: "ادعا پذیرفته شد. ادعای بعدی با شواهد جور نیست.",
            },
          ],
        ],
      }),
      "11-report-claim-failed": EDITOR({
        c: [
          [
            "برداشتن جمله",
            {
              done: "جمله برداشته شد",
              toast:
                "جمله از متن برداشته شد. «بررسی دوباره‌ی ادعاها» شمار را به‌روز می‌کند.",
            },
          ],
        ],
      }),
      "11-report-publish": {
        c: [
          [
            "انتشار نسخه‌ی ۲",
            {
              go: "12-report",
              toast: "نسخه‌ی ۲ منتشر شد و خوانندگان آن را می‌بینند.",
            },
          ],
        ],
      },

      "12-report": {},
      "12-report-feedback": {},
      "12-report-old-version": {},
      "12-report-trial": {},
      "12-report-error": {},
      "12-report-correcting": {
        c: [
          [
            "خطایی نبود",
            {
              go: "12-report",
              toast: "خطایی نبود؛ پیام «در حال اصلاح» برداشته شد.",
            },
          ],
          [
            "اصلاح کن",
            {
              go: "11-report-editor",
              toast: "پیش‌نویس تازه‌ای از روی نسخه‌ی منتشرشده باز شد.",
            },
          ],
        ],
      },
      "12-report-withdraw": {
        c: [
          [
            "پس گرفتن نسخه‌ی ۲",
            {
              go: "12-report-withdrawn",
              toast: "نسخه پس گرفته شد. خوانندگان فقط یادداشت شما را می‌بینند.",
            },
          ],
        ],
      },
      "12-report-withdrawn": {},

      "13-settings-profile": {
        c: [
          ["ذخیره", { toast: "نمایه ذخیره شد." }],
          [
            "افزودن برچسب",
            {
              toast:
                "در محصول، برچسب‌های بسته‌ی مد این‌جا برای انتخاب می‌آیند.",
            },
          ],
          [
            "افزودن عدد",
            { toast: "در محصول، ردیف تازه‌ای برای یک عدد مشتری باز می‌شود." },
          ],
        ],
      },
      "13-settings-files": {
        c: [
          [
            "حذف@1",
            {
              toast:
                "در محصول، پیش از حذف «sales-1404.csv» و همه‌ی سطرهایش تأیید خواسته می‌شود.",
            },
          ],
          [
            "حذف@2",
            {
              toast:
                "در محصول، پیش از حذف «reviews-1405.csv» و همه‌ی سطرهایش تأیید خواسته می‌شود.",
            },
          ],
          ["حذف@3", { toast: "«orders.csv» پذیرفته نشده بود و حذف شد." }],
          [
            "ذخیره و شمارش دوباره",
            { toast: "پیوندها ذخیره شد و شمارش دوباره در صف کارها گذاشته شد." },
          ],
        ],
      },
      "13-settings-files-upload": {
        c: [
          [
            "بارگذاری",
            {
              go: "13-settings-files",
              toast: "پرونده بارگذاری شد و خوانده می‌شود.",
            },
          ],
        ],
      },
      "13-settings-people": {
        c: [
          ["دعوت", "13-settings-people-invite"],
          [
            "تغییر نقش",
            {
              menu: [
                { label: "مدیر", toast: "نقش‌ها به‌روز شد." },
                { label: "تحلیلگر", toast: "نقش‌ها به‌روز شد." },
                { label: "خواننده", toast: "نقش‌ها به‌روز شد." },
              ],
              label: "نقش",
            },
          ],
          [
            "برداشتن@1",
            {
              toast: "در محصول، پیش از برداشتن «مینا راد» تأیید خواسته می‌شود.",
            },
          ],
          [
            "برداشتن@2",
            {
              toast: "در محصول، پیش از برداشتن «کاوه نیک» تأیید خواسته می‌شود.",
            },
          ],
          [
            "لغو دعوت",
            { done: "دعوت لغو شد", toast: "دعوت nika@example.com لغو شد." },
          ],
        ],
      },
      "13-settings-people-invite": {
        c: [
          [
            "فرستادن دعوت",
            { go: "13-settings-people", toast: "دعوت‌نامه فرستاده شد." },
          ],
        ],
      },
      "13-settings-data": {
        c: [
          [
            "دریافت همه‌چیز",
            {
              done: "در حال ساختن بسته",
              toast: "بسته‌ی همه‌چیز ساخته می‌شود؛ پیوند آن ۷ روز می‌ماند.",
            },
          ],
        ],
      },
      "13-settings-data-delete": {
        c: [
          [
            "حذف برای همیشه",
            { go: "01-sign-in", toast: "فضای کاری «برند نمونه» حذف شد." },
          ],
        ],
      },

      "14-jobs": {
        c: [
          [
            "دوباره اجرا کن گردآوری «شبکه‌ی ب»",
            {
              done: "در صف",
              toast: "گردآوری «شبکه‌ی ب» دوباره در صف گذاشته شد.",
            },
          ],
          [
            "دوباره اجرا کن گردآوری «مجله‌ی نمونه»",
            {
              done: "در صف",
              toast: "گردآوری «مجله‌ی نمونه» دوباره در صف گذاشته شد.",
            },
          ],
        ],
      },
      "14-workspaces": {
        c: [
          [
            "ویرایش",
            {
              toast:
                "ویرایش فضای کاری در این وایرفریم‌ها کشیده نشده است؛ نام، ویرایش‌ها و وضعیت همان‌هایی‌اند که «فضای کاری تازه» می‌پرسد.",
            },
          ],
        ],
      },
      "14-workspace-new": {
        c: [
          [
            "ساختن و دعوت",
            {
              go: "14-workspaces",
              toast: "فضای کاری ساخته شد و دعوت‌نامه به نخستین مدیر رفت.",
            },
          ],
        ],
      },
      "14-edition-people": {
        c: [
          [
            "افزودن",
            {
              toast:
                "تحلیلگر به ویرایش «مد، فارسی» افزوده شد و اگر تازه باشد، دعوت‌نامه می‌گیرد.",
            },
          ],
          [
            "برداشتن",
            {
              done: "برداشته شد",
              toast: "این تحلیلگر از ویرایش «مد، فارسی» برداشته شد.",
            },
          ],
        ],
      },
      "15-public": {
        c: [
          [
            "شرایط@1",
            {
              toast:
                "در محصول، شرایط استفاده‌ی «شبکه‌ی الف» در برگه‌ی تازه باز می‌شود.",
            },
          ],
          [
            "شرایط@2",
            {
              toast:
                "در محصول، شرایط استفاده‌ی «ویکی‌پدیای فارسی» در برگه‌ی تازه باز می‌شود.",
            },
          ],
          [
            "شرایط@3",
            {
              toast:
                "در محصول، شرایط استفاده‌ی «مجله‌ی نمونه» در برگه‌ی تازه باز می‌شود.",
            },
          ],
          [
            "فرستادن",
            {
              toast:
                "درخواست شما فرستاده شد. پاسخ را به راه تماسی که نوشتید می‌فرستیم.",
            },
          ],
        ],
      },
    },
  };
})();

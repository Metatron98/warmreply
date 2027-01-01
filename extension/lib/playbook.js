(function (root, factory) {
  if (typeof module === "object" && module.exports) {
    module.exports = factory();
  } else {
    root.WarmReplyPlaybook = factory();
  }
})(typeof globalThis !== "undefined" ? globalThis : this, function () {
  "use strict";

  const techniques = [
    {
      id: "active-listening",
      name: "积极倾听",
      en: "Active listening",
      summary: "先复述对方说的内容和感受，确认自己听懂了，再表达自己的想法。",
      steps: ["抓住对方话里的一个具体细节", "用自己的话说出对方的感受", "停一下，等对方确认或补充"],
      example: "听起来你今天真的被这件事消耗了不少，是那种怎么做都使不上劲的感觉吗？",
      when: ["*"],
      source: "Carl Rogers 以人为中心疗法；Thomas Gordon 积极倾听",
    },
    {
      id: "empathy-first",
      name: "先共情再回应",
      en: "Empathy before advice",
      summary: "对方有情绪时，先接住情绪，不急着讲道理或给解决方案。",
      steps: ["识别情绪词（累、委屈、烦、开心…）", "用一句话回应情绪", "对方没求助前不主动开药方"],
      example: "换作是我也会难受，你已经撑了很久了。",
      when: ["bad_mood", "ill", "conflict", "apology", "busy"],
      source: "《非暴力沟通》马歇尔·卢森堡（观察—感受—需要—请求）",
    },
    {
      id: "validation",
      name: "情绪确认",
      en: "Validation",
      summary: "承认对方的感受是合理的、可以被理解的，而不是否定或比较。",
      steps: ["说出你听到的情绪", "表达“这很正常”", "避免说“这有什么”“别想太多”"],
      example: "这种时候会焦虑太正常了，谁站在你的位置都会紧张。",
      when: ["bad_mood", "ill", "conflict", "apology"],
      source: "辩证行为疗法（DBT）中的情绪确认技巧",
    },
    {
      id: "soft-startup",
      name: "温和开场",
      en: "Soft start-up",
      summary: "谈分歧时先描述事情和自己的感受，不攻击对方的性格或动机。",
      steps: ["用“我”开头说感受", "只谈眼下这一件事", "提出一个具体的小请求"],
      example: "刚才那句话说出口我有点难受，我们能不能慢慢把这件事说开？",
      when: ["conflict", "apology"],
      source: "John Gottman 婚姻实验室：温和开场（soft start-up）",
    },
    {
      id: "open-question",
      name: "开放式提问",
      en: "Open-ended questions",
      summary: "用“怎么、什么、哪一点”提问，让对方愿意多讲，而不是只能用“是/不是”回答。",
      steps: ["选一个具体细节", "问感受或经过，而不是查户口", "一次只问一个问题"],
      example: "当时最让你开心的是哪一刻呀？",
      when: ["*", "good_news", "sharing", "question"],
      source: "通用沟通教练方法（开放式 vs 封闭式提问）",
    },
    {
      id: "specific-praise",
      name: "具体赞美",
      en: "Specific praise",
      summary: "夸具体细节和它带来的感受，比“你真棒”更真诚、更有力量。",
      steps: ["指出具体做了什么", "说出它为什么打动人", "避免夸张和比较"],
      example: "你把这个方案里每个人在意的地方都照顾到了，真的很用心。",
      when: ["good_news", "compliment", "sharing"],
      source: "戴尔·卡耐基《人性的弱点》：真诚而具体的欣赏",
    },
    {
      id: "yes-and",
      name: "接梗延展",
      en: "Yes, and",
      summary: "先接住对方的情绪或玩笑，再加一点自己的内容，让对话自然滚下去。",
      steps: ["认可对方的点", "补一个画面或小感受", "把话头轻轻递回去"],
      example: "哈哈哈这个画面感太强了，我现在脑子里全是那个场景，后来呢？",
      when: ["sharing", "greeting", "default"],
      source: "即兴戏剧的 Yes, And 原则",
    },
    {
      id: "mirroring",
      name: "镜像用词",
      en: "Mirroring",
      summary: "自然复用对方刚说过的关键词和节奏，让对方感觉被理解、在同一频道上。",
      steps: ["留意对方话里的关键词", "在自己的回复里用同一个词", "保持相近的句子长度"],
      example: "你说那种“悬着”的感觉，我懂，就是事情没落地之前心一直放不下来。",
      when: ["*"],
      source: "Rapport 建立技巧中的镜像（mirroring）",
    },
    {
      id: "warm-close",
      name: "温暖收尾",
      en: "Warm close",
      summary: "结束对话时表达今天聊天的感受，并留下一个具体的下次。",
      steps: ["说一句今天的真实感受", "给一个照顾自己的小提醒", "约定下次或说晚安"],
      example: "今天跟你聊天很开心，早点睡，明天还想听你讲后续。",
      when: ["farewell"],
      source: "积极关系维护中的“温暖告别”实践",
    },
    {
      id: "self-disclosure",
      name: "适度自我暴露",
      en: "Appropriate self-disclosure",
      summary: "分享一点相似的小经历来拉近距离，但不抢走对方的话题中心。",
      steps: ["说一个短小的相似感受", "马上把话头还给对方", "不比较谁更惨"],
      example: "我之前也遇到过类似的，当时心里也乱糟糟的，你后来是怎么缓过来的？",
      when: ["default", "sharing", "good_news", "bad_mood"],
      source: "社会渗透理论（Altman & Taylor）：关系深度来自适度、对等的自我暴露",
    },
    {
      id: "specific-thanks",
      name: "具体感谢",
      en: "Specific gratitude",
      summary: "感谢对方具体做的事和它带来的影响，而不是只说“谢谢”。",
      steps: ["说出对方做了什么", "说出对你的具体影响", "让对方知道你真的很受用"],
      example: "谢谢你刚才特意提醒我，不然我可能真的会忘，帮大忙了。",
      when: ["thanks"],
      source: "积极心理学中的感恩表达（具体化、对象化）",
    },
    {
      id: "kind-boundary",
      name: "温柔而有边界",
      en: "Kind boundaries",
      summary: "拒绝或保留意见时：先肯定在意，再清楚说明，再给一个替代方案。",
      steps: ["表达感谢或在意", "直接但不生硬地说“不/再想想”", "给出替代时间或方式"],
      example: "谢谢你想到我！我今天实在安排不开，周末我们换个时间可以吗？",
      when: ["invite", "question"],
      source: "非暴力沟通 + 坚定沟通（assertiveness）",
    },
    {
      id: "apology-repair",
      name: "有效道歉与修复",
      en: "Apology and repair",
      summary: "道歉要说清责任、理解影响，并给出修补方案，而不是一句“对不起”带过。",
      steps: ["承认具体行为", "说出对对方的影响", "提出怎么补救"],
      example: "刚才那句话确实让你不舒服了，是我没顾及你的感受，我以后会先问一句再说。",
      when: ["apology", "conflict"],
      source: "John Gottman 修复尝试（repair attempts）；有效道歉研究",
    },
    {
      id: "curiosity-followup",
      name: "细节追问",
      en: "Curiosity follow-up",
      summary: "从对方的话里挑一个具体细节追问，比换话题更能让对话深入。",
      steps: ["挑一个名词、时间或情绪词", "围绕它问经过或感受", "认真听下一个回答"],
      example: "你刚才说加班到很晚，是哪个项目呀？是不是快上线了？",
      when: ["busy", "good_news", "sharing", "default"],
      source: "对话线程（conversational threading）实践",
    },
    {
      id: "calm-reassure",
      name: "稳定安抚",
      en: "Calm reassurance",
      summary: "对方生病、忙乱或疲惫时，用简短稳定的关心和具体帮助让对方安心。",
      steps: ["先确认现状（还好吗/忙到几点）", "给一句不施压的陪伴", "提供具体的小帮助"],
      example: "先别硬撑，手头的事能放就放一放，需要我带点吃的或药吗？",
      when: ["ill", "busy", "bad_mood"],
      source: "支持性沟通（supportive communication）研究",
    },
  ];

  const principles = [
    "先接住情绪，再回应事情；对方没求助前不急着说教。",
    "真诚 > 油腻：不用土味情话、不夸张承诺、不操纵对方。",
    "多问开放问题，把话头交还给对方，一次只问一件事。",
    "具体一点：具体的赞美、具体的感谢、具体的追问。",
    "尊重边界：拒绝要温柔而清楚，不冷暴力、不阴阳怪气。",
    "不编造没发生过的事；不确定就用问句确认。",
  ];

  const references = [
    { title: "《非暴力沟通》马歇尔·卢森堡", note: "观察—感受—需要—请求；先共情再表达请求。" },
    { title: "Carl Rogers / Thomas Gordon：积极倾听", note: "复述内容与感受，让对方确认被听见。" },
    { title: "John Gottman：温和开场与修复尝试", note: "冲突时谈具体事情与自己感受，及时修复。" },
    { title: "戴尔·卡耐基《人性的弱点》", note: "真诚、具体的欣赏与关心。" },
    { title: "DBT 情绪确认（Validation）", note: "承认感受合理，不否定、不比较。" },
    { title: "即兴戏剧 Yes, And 原则", note: "接受对方给的设定，再添一点自己的内容。" },
    { title: "社会渗透理论（Altman & Taylor）", note: "适度、对等的自我暴露拉近距离。" },
  ];

  const intents = [
    { id: "greeting", label: "打招呼" },
    { id: "question", label: "在问问题" },
    { id: "invite", label: "发出邀请" },
    { id: "thanks", label: "表达感谢" },
    { id: "apology", label: "道歉/求和" },
    { id: "compliment", label: "夸奖/示好" },
    { id: "bad_mood", label: "心情不好" },
    { id: "good_news", label: "分享好消息" },
    { id: "ill", label: "身体不舒服" },
    { id: "busy", label: "很忙/很累" },
    { id: "farewell", label: "告别/晚安" },
    { id: "conflict", label: "闹矛盾/生气" },
    { id: "sharing", label: "分享内容" },
    { id: "default", label: "日常闲聊" },
  ];

  const rules = {
    greeting: ["你好", "您好", "哈喽", "嗨", "hello", "hi", "在吗", "在不在", "早安", "早上好", "上午好", "中午好", "下午好", "晚上好", "早呀", "嘿"],
    invite: ["一起", "要不要", "有空吗", "有空不", "出来", "约个", "约饭", "吃饭", "看电影", "喝咖啡", "周末", "去不去", "来不来", "出来玩", "wanna", "let's", "hang out", "join me"],
    thanks: ["谢谢", "感谢", "多谢", "thanks", "thank you", "辛苦你了", "麻烦你了", "帮大忙"],
    apology: ["对不起", "抱歉", "不好意思", "是我不好", "我错了", "sorry", "apologize", "原谅我"],
    compliment: ["好看", "漂亮", "可爱", "厉害", "优秀", "真棒", "好棒", "喜欢你", "好帅", "帅", "好美", "聪明", "牛", "sweet", "cute", "pretty", "awesome", "amazing"],
    bad_mood: ["难过", "伤心", "心烦", "好烦", "压力", "崩溃", "不开心", "沮丧", "焦虑", "难受", "委屈", "心累", "好累", "累了", "累死", "撑不住", "扛不住", "受不了", "掏空", "郁闷", "想哭", "哭了", "失眠", "孤独", "sad", "tired", "stressed", "anxious", "upset", "depressed", "exhausted"],
    good_news: ["太好了", "成功了", "通过了", "拿到", "录取", "升职", "加薪", "考上", "中奖", "offer", "passed", "got the", "兴奋", "好消息"],
    ill: ["生病", "感冒", "发烧", "头疼", "头痛", "嗓子", "咳嗽", "不舒服", "吃药", "医院", "打针", "肚子疼", "胃疼", "sick", "fever", "headache"],
    busy: ["好忙", "在忙", "忙死", "加班", "开会", "赶工", "deadline", "忙完", "busy", "overtime"],
    farewell: ["拜拜", "再见", "晚安", "先走了", "回头聊", "改天聊", "下次聊", "先睡了", "bye", "good night", "see you"],
    conflict: ["生气", "吵架", "冷战", "不理我", "不想理", "怎么能", "过分", "失望", "别理我", "讨厌你", "都怪你", "angry", "ignore me"],
    sharing: ["你看", "分享", "推荐", "给你看", "照片", "图片", "好听的", "好看的", "视频", "链接", "look at", "check this out", "分享给你"],
  };

  const emotionalWords = ["累", "难过", "烦", "压力", "崩溃", "不开心", "委屈", "焦虑", "难受", "生气", "伤心", "开心", "高兴", "兴奋", "紧张", "害怕", "失落", "孤独"];

  const questionWords = ["吗", "呢？", "怎么", "为什么", "为啥", "如何", "能不能", "可不可以", "有没有", "哪个", "哪里", "几点", "什么时候", "是不是", "要不要", "how", "why", "what", "when", "where", "can you", "could you", "would you"];

  return {
    version: "1.0.0",
    techniques,
    principles,
    references,
    intents,
    rules,
    emotionalWords,
    questionWords,
  };
});

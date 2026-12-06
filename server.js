import express from "express";
import dotenv from "dotenv";

dotenv.config();

const app = express();
const PORT = process.env.PORT || 3000;

app.use(express.json({ limit: "2mb" }));
app.use(express.static("public"));

app.post("/api/project", async (req, res) => {
  const p = req.body || {};

  if (!p.idea || !p.idea.trim()) {
    return res.status(400).json({
      error: "كتبي فكرة القصة أولاً"
    });
  }

  if (!process.env.OPENAI_API_KEY || !process.env.OPENAI_MODEL) {
    return res.status(503).json({
      error: "خاص إعداد الذكاء الاصطناعي في الاستضافة."
    });
  }

  const count = p.kind === "film"
    ? 1
    : Math.max(1, Math.min(30, Number(p.episodes) || 6));

  const prompt = `
أنت كاتب سيناريو ومخرج سينمائي محترف.
أنشئ ${p.kind === "film" ? "فيلماً" : "مسلسلاً"}.
الفكرة: ${p.idea}
النوع: ${p.genre}
اللغة: ${p.lang}
الأسلوب: ${p.style}
عدد الحلقات: ${count}
الشخصيات: ${p.characters || "اقترح شخصيات"}

أعد JSON فقط بالشكل التالي:
{
"title":"عنوان المشروع",
"logline":"ملخص القصة",
"characters":[
{"name":"الاسم","role":"الدور","appearance":"الملامح","clothes":"الملابس","voice":"الصوت"}
],
"continuity_rules":["حافظ على ملامح الوجه والشعر والصوت والملابس"],
"episodes":[
{
"number":1,
"title":"عنوان الحلقة",
"summary":"ملخص الحلقة",
"scenes":[
{"number":1,"title":"عنوان المشهد","visual":"وصف المشهد","dialogue":"الحوار"}
]
}
]
}
أنشئ ${count} حلقة، في كل حلقة 4 مشاهد على الأقل.
حافظ على استمرارية الشخصيات والأحداث.
`;

  try {
    const response = await fetch(
      "https://api.openai.com/v1/responses",
      {
        method: "POST",
        headers: {
          "Authorization": Bearer ${process.env.OPENAI_API_KEY},
          "Content-Type": "application/json"
        },
        body: JSON.stringify({
          model: process.env.OPENAI_MODEL,
          input: prompt
        })
      }
    );

    const result = await response.json();

    if (!response.ok) {
      console.error(result);
      return res.status(502).json({
        error: "وقع مشكل في خدمة الذكاء الاصطناعي."
      });
    }

    const output = result.output
      ?.flatMap(x => x.content || [])
      .find(x => x.type === "output_text")?.text;

    if (!output) {
      throw new Error("لم يصل نص السيناريو");
    }

    const cleaned = output
      .replace(/^json\s*/i, "")
      .replace(/\s*$/i, "")
      .trim();

    res.json(JSON.parse(cleaned));

  } catch (error) {
    console.error(error);
    res.status(500).json({
      error: "تعذر إنشاء المشروع."
    });
  }
});

app.get("/api/health", (req, res) => {
  res.json({ ok: true });
});

app.listen(PORT, () => {
  console.log("Mashhad Studio running on port " + PORT);
});

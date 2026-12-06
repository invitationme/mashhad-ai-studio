import express from "express";
import dotenv from "dotenv";

dotenv.config();

const app = express();
const PORT = process.env.PORT || 3000;

app.use(express.json({ limit: "2mb" }));
app.use(express.static("public"));

app.post("/api/project", async (req, res) => {
  const {
    idea,
    kind = "series",
    genre = "رومانسي",
    lang = "الدارجة المغربية",
    style = "واقعي سينمائي",
    episodes = 6,
    minutes = 8,
    characters = ""
  } = req.body || {};

  if (typeof idea !== "string" || !idea.trim()) {
    return res.status(400).json({
      error: "كتبي فكرة القصة أولاً"
    });
  }

  const episodeCount = kind === "film"
    ? 1
    : Math.max(1, Math.min(30, Number(episodes) || 6));

  if (!process.env.OPENAI_API_KEY) {
    return res.status(503).json({
      error: "خاص إعداد مفتاح الذكاء الاصطناعي في الاستضافة."
    });
  }

  if (!process.env.OPENAI_MODEL) {
    return res.status(503).json({
      error: "خاص تحددي اسم موديل API في إعدادات الاستضافة."
    });
  }

  const prompt = `
أنت كاتب سيناريو ومخرج محترف.
أنشئ خطة ${kind === "film" ? "فيلم" : "مسلسل"} باللغة ${lang}.

فكرة القصة: ${idea}
النوع: ${genre}
الأسلوب البصري: ${style}
عدد الحلقات: ${episodeCount}
مدة الحلقة بالدقائق: ${minutes}
الشخصيات المطلوبة: ${characters || "اقترح شخصيات مناسبة"}

أعد JSON فقط بهذا الشكل:
{
  "title": "عنوان المشروع",
  "kind": "${kind}",
  "logline": "ملخص القصة",
  "characters": [
    {
      "name": "الاسم",
      "role": "الدور",
      "appearance": "وصف الملامح",
      "clothes": "الملابس",
      "voice": "وصف الصوت",
      "personality": "الطباع"
    }
  ],
  "continuity_rules": [
    "حافظ على نفس ملامح الوجه",
    "حافظ على الشعر والملابس والصوت"
  ],
  "episodes": [
    {
      "number": 1,
      "title": "عنوان الحلقة",
      "summary": "ملخص الحلقة",
      "scenes": [
        {
          "number": 1,
          "title": "عنوان المشهد",
          "visual": "وصف بصري مفصل",
          "dialogue": "الحوار مع أسماء المتحدثين"
        }
      ]
    }
  ]
}

أنشئ ${episodeCount} حلقة، وفي كل حلقة 4 مشاهد على الأقل.
اجعل الأحداث مترابطة والشخصيات ثابتة الملامح.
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
      console.error("OpenAI API error:", result);
      return res.status(502).json({
        error: "خدمة الذكاء الاصطناعي لم تستطع إنشاء المشروع."
      });
    }

    const outputText = result.output
      ?.flatMap(item => item.content || [])
      .find(item => item.type === "output_text")
      ?.text;

    if (!outputText) {
      return res.status(502).json({
        error: "لم يتم استلام سيناريو من الخدمة."
      });
    }

    const cleaned = outputText
      .replace(/^json\s*/i, "")
      .replace(/\s*$/i, "")
      .trim();

    const project = JSON.parse(cleaned);

    res.json(project);

  } catch (error) {
    console.error(error);
    res.status(500).json({
      error: "وقع خطأ أثناء إنشاء المشروع."
    });
  }
});

app.get("/api/health", (req, res) => {
  res.json({ ok: true });
});

app.listen(PORT, () => {
  console.log(Mashhad Studio running on port ${PORT});
});

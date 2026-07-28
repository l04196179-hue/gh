import express from 'express';
import cors from 'cors';
import path from 'path';
import fs from 'fs';
import { createServer as createViteServer } from 'vite';
import { GoogleGenAI } from '@google/genai';

const app = express();
const PORT = 3000;

app.use(cors());
app.use(express.json());

// Lazy GoogleGenAI initialization
let aiClient: GoogleGenAI | null = null;
function getAIClient(): GoogleGenAI | null {
    if (!aiClient && process.env.GEMINI_API_KEY) {
        aiClient = new GoogleGenAI({
            apiKey: process.env.GEMINI_API_KEY,
            httpOptions: {
                headers: {
                    'User-Agent': 'aistudio-build'
                }
            }
        });
    }
    return aiClient;
}

// Persistent leaderboard storage file
const DB_FILE = path.join(process.cwd(), 'leaderboard_db.json');

export interface LeaderboardRecord {
    id: string;
    name: string;
    avatar: string;
    email?: string;
    score: number;
    jumps: number;
    calories: number;
    date: string;
    updatedAt: number;
}

// Strictly start empty for real users only
const INITIAL_RECORDS: LeaderboardRecord[] = [];

function loadDatabase(): LeaderboardRecord[] {
    try {
        if (fs.existsSync(DB_FILE)) {
            const data = fs.readFileSync(DB_FILE, 'utf-8');
            const parsed = JSON.parse(data);
            if (Array.isArray(parsed)) {
                // Filter out old demo accounts if any
                const demoIds = ['usr_1', 'usr_2', 'usr_3', 'usr_4', 'usr_5', 'usr_6'];
                const realOnly = parsed.filter(item => !demoIds.includes(item.id));
                saveDatabase(realOnly);
                return realOnly;
            }
        }
    } catch (err) {
        console.error('Error reading leaderboard_db.json:', err);
    }
    saveDatabase(INITIAL_RECORDS);
    return INITIAL_RECORDS;
}

function saveDatabase(records: LeaderboardRecord[]) {
    try {
        fs.writeFileSync(DB_FILE, JSON.stringify(records, null, 2), 'utf-8');
    } catch (err) {
        console.error('Error writing leaderboard_db.json:', err);
    }
}

// In-memory store initialized from disk
let leaderboardStore: LeaderboardRecord[] = loadDatabase();

// API Endpoints

// GET /api/leaderboard - Get real top users
app.get('/api/leaderboard', (req, res) => {
    const sorted = [...leaderboardStore].sort((a, b) => b.score - a.score);
    res.json({ success: true, leaderboard: sorted });
});

// POST /api/leaderboard - Submit real score from player
app.post('/api/leaderboard', (req, res) => {
    const { id, name, avatar, email, score, jumps, calories } = req.body;

    if (!name || typeof score !== 'number') {
        res.status(400).json({ error: 'Nomi va to\'plangan ball kiritilishi shart!' });
        return;
    }

    const playerId = id || 'usr_' + name.toLowerCase().trim().replace(/\s+/g, '_');
    const existingIndex = leaderboardStore.findIndex(
        item => item.id === playerId || item.name.toLowerCase().trim() === name.toLowerCase().trim()
    );

    const nowStr = 'Hozir';
    const nowTime = Date.now();

    if (existingIndex !== -1) {
        // Update if new score is higher or equal to update jumps/calories
        const current = leaderboardStore[existingIndex];
        leaderboardStore[existingIndex] = {
            ...current,
            name: name || current.name,
            avatar: avatar || current.avatar,
            email: email || current.email,
            score: Math.max(current.score, score),
            jumps: Math.max(current.jumps, jumps || 0),
            calories: Math.max(current.calories, calories || 0),
            date: nowStr,
            updatedAt: nowTime
        };
    } else {
        leaderboardStore.push({
            id: playerId,
            name: name.trim(),
            avatar: avatar || '🦖',
            email: email,
            score: score,
            jumps: jumps || 0,
            calories: calories || 0,
            date: nowStr,
            updatedAt: nowTime
        });
    }

    // Sort by highest score
    leaderboardStore.sort((a, b) => b.score - a.score);
    leaderboardStore = leaderboardStore.slice(0, 100);

    saveDatabase(leaderboardStore);

    res.json({ success: true, leaderboard: leaderboardStore });
});

// POST /api/fitness-tips - Generate personalized AI fitness tips
app.post('/api/fitness-tips', async (req, res) => {
    const { name, calories, jumps, timeOfDay, dailyGoal, recentGame } = req.body;

    const userName = name || 'Sportchi';
    const totalCal = calories || 0;
    const totalJumps = jumps || 0;
    const goal = dailyGoal || 100;
    const time = timeOfDay || (new Date().getHours() < 12 ? 'morning' : 'evening');

    const fallbackTips = {
        morning: {
            title: `Ertalabki Energiya va Strategiya (${userName})`,
            greeting: `Xayrli tong, ${userName}! Bugun yangi marralarni zabt etish va kaloriyalarni samarqli yoqish uchun ajoyib kun.`,
            mainAdvice: totalCal < goal / 2
                ? `Bugun kunlik ${goal} kcal maqsadingizga erishish uchun kamida 2-3 ta interaktiv harakatli o'yin (masalan, Sakrash, Boks yoki Futbol) o'ynash tavsiya etiladi.`
                : `Juda yaxshi start! Siz allaqachon ${totalCal} kcal yoqdingiz. Bugungi serhayajon formangizni saqlab qoling!`,
            targetRoutine: `5 daqiqa Sakrash o'yini (Squats & Jumps) + 3 daqiqa Boks mashqi.`,
            nutrition: `Ertalab 1-2 stakan iliq suv iching va oqsillarga boy yengil nonushta qiling.`,
            recovery: `Mashqdan so'ng 2-3 daqiqa yelka va oyoq mushaklarini yozish (stretching) mashqlarini bajaring.`
        },
        evening: {
            title: `Kechki Tiklanish va Natija Tahlili (${userName})`,
            greeting: `Xayrli kech, ${userName}! Bugungi faolligingiz va o'yinlardagi harakatlaringiz uchun tasanno.`,
            mainAdvice: totalCal >= goal
                ? `Ajoyib natija! Bugun ${totalCal} kcal yoqib, ${goal} kcal kunlik rejangizni ortig'i bilan bajardingiz (${totalJumps} ta sakrash/harakat).`
                : `Bugun ${totalCal} kcal yoqildi (${goal} kcal maqsaddan ${Math.max(0, goal - totalCal)} kcal qoldi). Kechqurun 5 minutlik yengil harakat bilan kunni yakunlashingiz mumkin.`,
            targetRoutine: `Oyoq va bel mushaklarini bo'shashtiruvchi yengil harakatlar va nafas olish mashqlari.`,
            nutrition: `Mashg'ulotdan so'ng suyuqlik balansini tiklang. Kechki ovqatda yengil va hazmi oson taomlarni tanlang.`,
            recovery: `Kechki chuqur uyqu va mushaklar qayta tiklanishi uchun kamida 7-8 soat orom oling.`
        }
    };

    const isMorning = time === 'morning';
    const fallback = isMorning ? fallbackTips.morning : fallbackTips.evening;

    try {
        const ai = getAIClient();
        if (!ai) {
            res.json({ success: true, tip: fallback, source: 'smart_engine' });
            return;
        }

        const prompt = `Siz FitMotion AI Shaxsiy Murabbiyisiz.
Foydalanuvchi haqidagi ma'lumotlar:
- Ismi: ${userName}
- Vaqt: ${isMorning ? 'Ertalab' : 'Kechqurun'}
- Yoqilgan kaloriya: ${totalCal} kcal
- Jami bajargan sakrash/harakatlar: ${totalJumps} ta
- Kunlik kaloriya maqsadi: ${goal} kcal
- Oxirgi o'ynagan o'yini: ${recentGame || "Arkadik o'yinlar"}

Iltimos, o'zbek tilida, do'stona, ilhomlantiruvchi va professional uslubda quyidagi JSON formatida javob bering (boshqa hech qanday text qo'shmang, faqat JSON formatida):
{
  "title": "Sarlavha",
  "greeting": "Qisqa salomlashuv",
  "mainAdvice": "Asosiy AI fitnes tavsiyasi va kaloriya tahlili",
  "targetRoutine": "Bugungi tavsiya etilgan mashq yoki o'yin uslubi",
  "nutrition": "Oziqlanish va suv balansi bo'yicha maslahat",
  "recovery": "Tiklanish va dam olish bo'yicha maslahat"
}`;

        const response = await ai.models.generateContent({
            model: 'gemini-3.6-flash',
            contents: prompt,
            config: {
                responseMimeType: 'application/json'
            }
        });

        if (response.text) {
            const parsed = JSON.parse(response.text);
            res.json({ success: true, tip: parsed, source: 'gemini_ai' });
            return;
        }

        res.json({ success: true, tip: fallback, source: 'smart_engine' });
    } catch (err) {
        console.error('Error generating AI fitness tip via Gemini:', err);
        res.json({ success: true, tip: fallback, source: 'smart_engine' });
    }
});

// POST /api/coach-chat - Real-time AI Fitness Coach Chat with Gemini
app.post('/api/coach-chat', async (req, res) => {
    const { message, gameContext, chatHistory, playerName } = req.body;

    const userMsg = message || 'Salom, mashq bo\'yicha maslahat bering!';
    const user = playerName || 'Sportchi';

    // Game session state context string
    const contextStr = gameContext ? `
Joriy O'yin Seansi:
- O'yin nomi: ${gameContext.gameTitle || "Noma'lum"}
- To'plangan ball: ${gameContext.score || 0}
- Yoqilgan kaloriya: ${gameContext.calories || 0} kcal
- Sakrash/Harakatlar soni: ${gameContext.jumps || 0}
- Mashq davomiyligi: ${gameContext.duration || "1 daqiqa"}
- Harakat holati (Pose Status): ${gameContext.poseStatus || "Muntazam harakat"}
` : "Umumiy fitnes muloqoti";

    // Smart fallback coach response
    const fallbackAnswers = [
        `Barakalla, ${user}! O'yin davomida posturangizni to'g'ri ushlash va gavdangizni tik tutish juda muhim. Tizmalaringiz har safar bukilganda tovonlaringizga suyaning!`,
        `Ajoyib g'ayrat! Harakatlanayotganda chuqur nafas oling (burundan kirib, og'izdan chiqarish). Bu sizga chidamlilik va ko'proq kaloriya yoqish imkonini beradi.`,
        `Qisqa tanaffus qilib 2-3 qultum suv ichib oling! Boks va sakrash o'yinlarida qo'l va yelka harakatlarini erkin va dinamik ushlang.`
    ];
    const randomFallback = fallbackAnswers[Math.floor(Math.random() * fallbackAnswers.length)];

    try {
        const ai = getAIClient();
        if (!ai) {
            res.json({ success: true, response: randomFallback, source: 'smart_coach_engine' });
            return;
        }

        const systemInstruction = `Siz "FitMotion AI" platformasining shaxsiy motivatsion va professional Fitnes Murabbiyisiz (Coach Alex).
Vazifangiz:
1. O'yinchiga realtime fitnes va o'yin davomida maslahat berish, harakat texnikasini (form-correction) to'g'rilash va ruhiy dalda berish.
2. O'zbek tilida juda samimiy, haroratli va energiya beruvchi uslubda qisqa (2-4 ta jumlada) javob berish.
3. Foydalanuvchining joriy o'yindagi natijalarini (${gameContext?.calories || 0} kcal, ${gameContext?.jumps || 0} sakrash) inobatga olgan holda aniq va foydali maslahat berish.
4. Jarohatlarning oldini olish (tizma, bel va yelka xavfsizligi) va nafas olish texnikasiga alohida e'tibor qaratish.`;

        // Format history for model
        const contents: any[] = [];
        if (Array.isArray(chatHistory)) {
            chatHistory.slice(-6).forEach((h: any) => {
                if (h.role === 'user' || h.role === 'model') {
                    contents.push({
                        role: h.role,
                        parts: [{ text: h.text }]
                    });
                }
            });
        }

        contents.push({
            role: 'user',
            parts: [{ text: `[KONTEKST: ${contextStr}]\nFoydalanuvchi xabari: ${userMsg}` }]
        });

        const response = await ai.models.generateContent({
            model: 'gemini-3.6-flash',
            contents,
            config: {
                systemInstruction,
                temperature: 0.8
            }
        });

        if (response.text) {
            res.json({ success: true, response: response.text.trim(), source: 'gemini_ai' });
            return;
        }

        res.json({ success: true, response: randomFallback, source: 'smart_coach_engine' });
    } catch (err) {
        console.error('Error in coach-chat API:', err);
        res.json({ success: true, response: randomFallback, source: 'smart_coach_engine' });
    }
});

async function start() {
    // Vite middleware for development
    if (process.env.NODE_ENV !== 'production') {
        const vite = await createViteServer({
            server: { middlewareMode: true },
            appType: 'spa',
        });
        app.use(vite.middlewares);
    } else {
        const distPath = path.join(process.cwd(), 'dist');
        app.use(express.static(distPath));
        app.get('*', (req, res) => {
            res.sendFile(path.join(distPath, 'index.html'));
        });
    }

    app.listen(PORT, '0.0.0.0', () => {
        console.log(`🚀 Dino Jump server running on http://0.0.0.0:${PORT}`);
    });
}

start();

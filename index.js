// index.js
require("dotenv").config();
const express = require("express");
const cors = require("cors");
const axios = require("axios");

const app = express();

// 환경변수
const PORT = process.env.PORT || 4000;
const NAVER_CLIENT_ID = process.env.NAVER_CLIENT_ID;
const NAVER_CLIENT_SECRET = process.env.NAVER_CLIENT_SECRET;

if (!NAVER_CLIENT_ID || !NAVER_CLIENT_SECRET) {
  console.warn(
    "[WARN] NCP_CLIENT_ID / NCP_CLIENT_SECRET 이 설정되지 않았습니다. .env 파일을 확인하세요."
  );
}

// 미들웨어
app.use(cors());          // 필요하면 origin 제한 걸어도 됨
app.use(express.json());  // JSON body 파싱

// health check
app.get("/health", (req, res) => {
  res.json({ status: "ok", time: new Date().toISOString() });
});

/**
 * Direction5 경로 요청용 엔드포인트
 * POST /direction5
 * body 예시:
 * {
 *   "start": { "lat": 37.1234, "lng": 127.1234 },
 *   "goal":  { "lat": 37.5678, "lng": 127.5678 },
 *   "option": "trafast"       // (선택) 기본 trafast
 * }
 */
app.post("/direction5", async (req, res) => {
  try {
    const { start, goal, option } = req.body;

    if (!start || !goal || start.lat == null || start.lng == null || goal.lat == null || goal.lng == null) {
      return res.status(400).json({
        error: "start / goal 좌표(lat, lng)가 모두 필요합니다.",
      });
    }

    const drivingOption = option || "trafast";

    const url =
      "https://maps.apigw.ntruss.com/map-direction/v1/driving" +
      `?start=${start.lng},${start.lat}` +
      `&goal=${goal.lng},${goal.lat}` +
      `&option=${encodeURIComponent(drivingOption)}`;

    const headers = {
      "X-NCP-APIGW-API-KEY-ID": NAVER_CLIENT_ID,
      "X-NCP-APIGW-API-KEY": NAVER_CLIENT_SECRET,
    };

    const response = await axios.get(url, { headers });

    const data = response.data;

    // 필요한 데이터만 추려서 내려주고 싶으면 여기서 가공
    // 일단은 네이버 응답을 그대로 내려줌
    return res.json(data);
  } catch (err) {
    console.error("[/direction5] error:", err.response?.data || err.message);

    // 네이버 응답이 있을 때
    if (err.response) {
      return res.status(500).json({
        error: "Naver API error",
        status: err.response.status,
        data: err.response.data,
      });
    }

    // 기타 서버 에러
    return res.status(500).json({
      error: "Server error",
      message: err.message,
    });
  }
});

// 서버 시작
app.listen(PORT, () => {
  console.log(`Direction5 proxy server running on port ${PORT}`);
});
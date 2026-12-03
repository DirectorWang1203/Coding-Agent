// 获取天气预报
import axios from "axios";

// 工具描述
const get_weather_desc = {
    type: "function",
    function: {
        name: "get_weather",
        description: "获取指定城市今天及未来的天气，需要该城市的经纬度。使用场景：1) 用户指定要查询天气；2) 回复中涉及到需要查询天气的情况，确定天气后再回复。",
        parameters: {
            type: "object",
            properties: {
                longitude: { type: "string", description: "要查询天气城市的经度。" },
                latitude: { type: "string", description: "要查询天气城市的纬度。" },
                forecast_days: { type: "string", description: "1代表今天，2代表今天+明天，以此类推。" }
            },
            required: ["longitude", "latitude", "forecast_days"]
        }
    }
};

//获取天气预报的工具
async function get_weather({latitude, longitude, forecast_days}) {
    const url = 'https://api.open-meteo.com/v1/forecast';

    const response = await axios.get(url, {
        params: {
            latitude: latitude,
            longitude: longitude,
            // 获取日维度的最高温、最低温、天气代码等
            daily: 'weather_code,temperature_2m_max,temperature_2m_min',
            timezone: 'Asia/Shanghai', // 确保时区正确，避免跨天错乱
            forecast_days: forecast_days // 1代表今天，2代表今天+明天
        }
    });

    // 解析数据
    return response.data.daily;
}

export {get_weather_desc, get_weather};
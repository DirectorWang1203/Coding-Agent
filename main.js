import OpenAI from "openai";
import axios from "axios";

const host = new OpenAI({
    apiKey: process.env.API_KEY,
    baseURL: "https://maas.qianwenaiapi.com/compatible-mode/v1"
});

let block = true;
let runblock = 1;

const question = "北京昨天的天气怎么样？";

const tools = [
    {
        type: "function",
        function: {
            name: "get_time",
            description: "获取东八区当前年月日时分秒。使用场景：1) 用户询问当前时间；2) 部分其他工具调用需要年月日时分秒作为参数，调用获取。",
            parameters: {
                type: "object",
                properties: {

                },
                required: []
            }
        }
    },
    {
        type: "function",
        function: {
            name: "get_longlat",
            description: "获取指定城市的经纬度。使用场景：1) 用户指定要查询经纬度；2) 部分其他工具调用需要具体的经纬度作为参数，调用获取。",
            parameters: {
                type: "object",
                properties: {
                    cityName: { type: "string", description: "要查询经纬度的城市。" }
                },
                required: ["cityName"]
            }
        }
    },
    {
        type: "function",
        function: {
            name: "get_oldWeather",
            description: "获取指定城市今天及过去的天气，需要该城市的经纬度。使用场景：1) 用户指定要查询天气；2) 回复中涉及到需要查询天气的情况，确定天气后再回复。",
            parameters: {
                type: "object",
                properties: {
                    longitude: { type: "string", description: "要查询天气城市的经度。" },
                    latitude: { type: "string", description: "要查询天气城市的纬度。" },
                    start_date: { type: "string", description: "指定查询的日期，格式为：2025-12-01。" },
                    end_date: { type: "string", description: "指定查询截止的日期，查单日则与 start_date 相同，格式为：2025-12-01。" }
                },
                required: ["longitude", "latitude", "start_date", "end_date"]
            }
        }
    },
    {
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
    },
]

const messages = [
    // { role: "system" , content: "" },
    { role: "user", content: question }
]

// 获取当前时间的工具
async function get_time() {
    const now = new Date();
    return now.toLocaleString('zh-CN', {
        year: 'numeric', month: '2-digit', day: '2-digit',
        hour: '2-digit', minute: '2-digit', second: '2-digit',
        hour12: false,
        timeZone: 'Asia/Shanghai'
    });
}

// 获取经纬度的工具
async function get_longlat({cityName}) {
    const response = await axios.get('https://geocoding-api.open-meteo.com/v1/search', {
        params: {
            name: cityName,    // 支持中文，如 '上海'
            count: 1,
            language: 'zh',    // 返回中文名称
            format: 'json'
        }
    })

    console.log('经纬度工具返回：', response.data)

    if (response.data && response.data.results?.length > 0) {
        return JSON.stringify(response.data);
    } else {
        return '未找到该城市';
    }
}

// 获取过往天气的工具
async function get_oldWeather({longitude, latitude, start_date, end_date}) {
    const url = 'https://archive-api.open-meteo.com/v1/archive';
    const params = {
        longitude: longitude,
        latitude: latitude,
        start_date: start_date, // 指定查询的日期
        end_date: end_date,   // 查单日则与 start_date 相同
        daily: 'temperature_2m_max,temperature_2m_min,precipitation_sum',
        timezone: 'Asia/Shanghai'
    };

    const response = await axios.get(url, { params });
    console.log('历史天气数据:', response.data.daily);
    return JSON.stringify(response.data.daily);
}

//获取天气的工具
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
const response = await get_weather({ longitude: 116.39723, latitude: 39.9075, forecast_days: 2 });
console.log(response);

// 思考 执行 观察
console.log("用户问题：", question);

while(block && runblock <= 5) {
    console.log(messages);
    const response = await host.chat.completions.create({
        model: "qwen4-max",
        messages: messages,
        tools: tools,
        tool_choice: "auto",
        parallel_tool_calls: true
    });
    console.log('agent回复：', response.choices[0].message.content);
    console.log('agent步骤：', response.choices[0]);

    messages.push(response.choices[0].message);

    if(response.choices[0].finish_reason === "tool_calls") {
        console.log('tool_calls:', response.choices[0].message.tool_calls);
        // messages.push({role: "tool", content: "北京2026年12月2日的天气为阴天"});

        for(let tool_call of response.choices[0].message.tool_calls) {
            const functionName = tool_call.function.name;
            const functionArgs = JSON.parse(tool_call.function.arguments);
            const functionId = tool_call.id;

            console.log(functionName, functionArgs, functionId);

            let functionResult;

            if(functionName === "get_time") {
                functionResult = await get_time();
            }else if (functionName === "get_longlat") {
                functionResult = await get_longlat(functionArgs);
            } else if (functionName === "get_oldWeather") {
                functionResult = await get_oldWeather(functionArgs);
            } else if (functionName === "get_weather") {
                functionResult = await get_weather(functionArgs);
            } else {
                functionResult = "错误！未知的工具名！";
            }

            messages.push({ role: "tool", tool_call_id: functionId, content: functionResult });
        }
    }

    if(response.choices[0].finish_reason === "stop") {
        block = false;
        console.log(messages);
    }

    runblock++;
}

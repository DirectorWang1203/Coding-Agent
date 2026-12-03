// 获取经纬度
import axios from "axios";

// 工具描述
const get_longlat_desc = {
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
};

// 获取经纬度的工具
const get_longlat = async function({cityName}) {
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

export {get_longlat_desc, get_longlat};
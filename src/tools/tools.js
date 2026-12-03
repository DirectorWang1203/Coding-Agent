import {get_time_desc, get_time} from "./get_time.js";
import {get_longlat_desc, get_longlat} from "./get_longlat.js";
import {get_oldWeather_desc, get_oldWeather} from "./get_oldWeather.js";
import {get_weather_desc, get_weather} from "./get_weather.js";

// 工具调用列表
const toolLists = [];
const toolNames = [];

toolLists.push(get_time_desc);
toolLists.push(get_longlat_desc);
toolLists.push(get_oldWeather_desc);
toolLists.push(get_weather_desc);

for (let toolDesc of toolLists) {
    toolNames.push(toolDesc.function.name);
}

// 工具集
const tools = {};

tools.get_time = get_time;
tools.get_longlat = get_longlat;
tools.get_oldWeather = get_oldWeather;
tools.get_weather = get_weather;

export {toolLists, toolNames, tools};
import {get_time_desc, get_time} from "./get/get_time.js";
import {get_longlat_desc, get_longlat} from "./get/get_longlat.js";
import {get_oldWeather_desc, get_oldWeather} from "./get/get_oldWeather.js";
import {get_weather_desc, get_weather} from "./get/get_weather.js";

import {read_dir_desc, read_dir} from "./read/read_dir.js";
import {read_file_desc, read_file} from "./read/read_file.js";

import {write_file_desc, write_file} from "./write/write_file.js";
import {edit_file_desc, edit_file} from "./write/edit_file.js";

// 工具调用列表
const toolLists = [];
const toolNames = [];

toolLists.push(get_time_desc);
toolLists.push(get_longlat_desc);
toolLists.push(get_oldWeather_desc);
toolLists.push(get_weather_desc);

toolLists.push(read_dir_desc);
toolLists.push(read_file_desc);

toolLists.push(write_file_desc);
toolLists.push(edit_file_desc);

for (let toolDesc of toolLists) {
    toolNames.push(toolDesc.function.name);
}

// 工具集
const tools = {};

tools.get_time = get_time;
tools.get_longlat = get_longlat;
tools.get_oldWeather = get_oldWeather;
tools.get_weather = get_weather;

tools.read_dir = read_dir;
tools.read_file = read_file;

tools.write_file = write_file;
tools.edit_file = edit_file;

export {toolLists, toolNames, tools};
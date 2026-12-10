import {getLonglatTool} from "./get/get_longlat.js";
import {getOldWeatherTool} from "./get/get_oldWeather.js";
import {getTimeTool} from "./get/get_time.js";
import {getWeatherTool} from "./get/get_weather.js";
import {readDirTool} from "./read/read_dir.js";
import {readFileTool} from "./read/read_file.js";
import {editFileTool} from "./write/edit_file.js";
import {writeFileTool} from "./write/write_file.js";

const totalTools = function(server) {
    const toolList = [
        getLonglatTool,
        getOldWeatherTool,
        getTimeTool,
        getWeatherTool,
        readDirTool,
        readFileTool,
        editFileTool,
        writeFileTool
    ]

    for(let tool of toolList) {
        server.tool(
            tool.name,
            tool.description,
            tool.inputSchema,
            tool.execute
        )
    }
}

export default totalTools;
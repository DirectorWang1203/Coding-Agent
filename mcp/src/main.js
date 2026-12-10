import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { StreamableHTTPServerTransport } from "@modelcontextprotocol/sdk/server/streamableHttp.js";

import express from "express";

import totalTools from "./controllers/tools/tools.js";

const app = express();
app.use(express.json());

// MCP 官方推荐的 HTTP 部署模式，为后续上云服务器做准备
const handleMcpRequest = async (req, res) => {
    // 每一次请求都重新声明实例，使用相同实例在HTTP请求中存在跨客户端数据泄露风险
    const server = new McpServer({
        name: "mcp",
        version: '0.0.1'
    }, {
        // 无状态实例，数据由我的 Server 端管理
        session: false
    })

    totalTools(server);

    // 为每个请求创建一个新的 transport 实例
    const transport = new StreamableHTTPServerTransport({
        sessionIdGenerator: undefined
    });

    // 清理
    res.on('close', () => {
        server.close();
        transport.close();
    });

    // 将 Express 的 req/res 交给 MCP transport 处理
    await server.connect(transport);
    await transport.handleRequest(req, res, req.body);
}

//
app.post('/mcp', handleMcpRequest);
app.get('/mcp', handleMcpRequest);
app.delete('/mcp', handleMcpRequest);

app.listen(8081, () => {
    console.log(`MCP Server listen on 8081`);
});
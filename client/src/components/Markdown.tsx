import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";
import rehypeHighlight from "rehype-highlight";
import "highlight.js/styles/github-dark.css";

type MarkdownProps = {
    content: string;
};

function Markdown({ content }: MarkdownProps) {
    return (
        <ReactMarkdown
            remarkPlugins={[remarkGfm]}
            rehypePlugins={[rehypeHighlight]}
            components={{
                // 自定义代码块：用 daisyUI 的 border 和 bg-base-200
                code({ node, className, children, ...props }) {
                    const match = /language-(\w+)/.exec(className || "");
                    const isInline = !match;
                    
                    if (isInline) {
                        return (
                            <code
                                className="px-1.5 py-0.5 rounded bg-base-200 text-sm font-mono"
                                {...props}
                            >
                                {children}
                            </code>
                        );
                    }
                    
                    return (
                        <div className="relative my-4">
                            <div className="absolute right-2 top-2 text-xs text-base-content/50">
                                {match[1]}
                            </div>
                            <pre className="bg-base-200 rounded-lg p-4 overflow-x-auto">
                                <code className={className} {...props}>
                                    {children}
                                </code>
                            </pre>
                        </div>
                    );
                },
                // 自定义表格：用 daisyUI 的 table
                table({ children }) {
                    return (
                        <div className="overflow-x-auto my-4">
                            <table className="table table-zebra table-sm">{children}</table>
                        </div>
                    );
                },
                // 自定义链接：新窗口打开
                a({ children, ...props }) {
                    return (
                        <a
                            className="link link-primary"
                            target="_blank"
                            rel="noopener noreferrer"
                            {...props}
                        >
                            {children}
                        </a>
                    );
                },
                // 自定义标题：加间距
                h1: ({ children }) => (
                    <h1 className="text-2xl font-bold mt-6 mb-3">{children}</h1>
                ),
                h2: ({ children }) => (
                    <h2 className="text-xl font-bold mt-5 mb-2">{children}</h2>
                ),
                h3: ({ children }) => (
                    <h3 className="text-lg font-semibold mt-4 mb-2">{children}</h3>
                ),
                // 自定义段落
                p: ({ children }) => <p className="my-2 leading-relaxed">{children}</p>,
                // 自定义列表
                ul: ({ children }) => (
                    <ul className="list-disc list-inside my-2 space-y-1">{children}</ul>
                ),
                ol: ({ children }) => (
                    <ol className="list-decimal list-inside my-2 space-y-1">{children}</ol>
                ),
                // 自定义引用
                blockquote: ({ children }) => (
                    <blockquote className="border-l-4 border-primary pl-4 my-4 italic text-base-content/70">
                        {children}
                    </blockquote>
                ),
            }}
        >
            {content}
        </ReactMarkdown>
    );
}

export default Markdown;
import {useRef, useState, useImperativeHandle} from "react";

// @ts-ignore
const Toast = function({ref}) {
    const [content, setContent] = useState('');
    const [time, setTime] = useState(-1);
    const interval = useRef(0);
    
    // 通过ref向父组件暴露子组件的自定义方法
    useImperativeHandle(ref, () => ({
        openToast: (content:string, count:number) => {
            if(typeof content !== 'string') {
                throw Error("弹窗内容需要为字符串，请勿传入" + typeof content +"类型");
            }
            if(count <= 0) {
                throw Error("倒计时需要大于0");
            }
            if(interval.current === 0) {
                setContent(content);
                setTime(() => count);
                interval.current = setInterval(() => {
                    setTime(prevState => {
                        if(prevState < 0) {
                            clearInterval(interval.current);
                            setContent('');
                            interval.current = 0;
                            return -1;
                        }
                        return prevState - 1;
                    })
                }, 1000)
            }
        }
    }))
    
    if(time <= -1) {
        return <></>
    } else {
        return (
            <div className={`alert alert-error transition-all duration-700 ${time <= 0 ? 'opacity-0' : ''}`}>
                <span className="tracking-wide select-none font-medium text-md">{content}</span>
            </div>
        )
    }
}

export default Toast;
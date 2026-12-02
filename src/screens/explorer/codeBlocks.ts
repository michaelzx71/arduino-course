export type TeachingBlock = { line: number; source: string; text: string; kind: 'event' | 'action' | 'control' | 'note' | 'other' };

// A faithful line-by-line learning aid: never changes or executes the original program.
export function explainCode(code: string): TeachingBlock[] {
  return code.split('\n').flatMap((raw, index) => {
    const source = raw.trim();
    if (!source) return [];
    const line = index + 1;
    const block = (text: string, kind: TeachingBlock['kind']): TeachingBlock[] => [{ line, source, text, kind }];
    if (source.startsWith('//')) return block('代码注释：用于说明程序，不会执行。', 'note');
    if (/^void\s+setup\s*\(\s*\)/.test(source)) return block('当 Arduino 启动：执行一次初始化', 'event');
    if (/^void\s+loop\s*\(\s*\)/.test(source)) return block('重复执行：不断运行下面的程序', 'event');
    if (/^#include/.test(source)) return block('引入程序库，使用对应元件的功能', 'note');
    if (/^[{};]+$/.test(source)) return block(source.includes('}') ? '结束当前代码块' : '开始代码块', 'control');
    // Only explain individual statements; compound lines are kept verbatim to avoid misleading students.
    const codePart = source.replace(/\/\/.*$/, '').trim();
    if ((codePart.match(/;/g) ?? []).length > 1) return block('这一行包含多条语句或循环条件，请对照原代码阅读。', 'other');
    let m = codePart.match(/^pinMode\s*\(\s*([^,]+),\s*(INPUT_PULLUP|INPUT|OUTPUT)\s*\)\s*;?$/);
    if (m) return block(`设置引脚 ${m[1]} 为${m[2] === 'OUTPUT' ? '输出' : m[2] === 'INPUT_PULLUP' ? '输入（启用内部上拉）' : '输入'}`, 'action');
    m = codePart.match(/^digitalWrite\s*\(\s*([^,]+),\s*([^\)]+)\)\s*;?$/);
    if (m) return block(`数字口 ${m[1]} 输出${m[2].trim() === 'HIGH' ? '高电平' : m[2].trim() === 'LOW' ? '低电平' : `：${m[2].trim()}`}`, 'action');
    m = codePart.match(/^analogWrite\s*\(\s*([^,]+),\s*([^\)]+)\)\s*;?$/);
    if (m) return block(`PWM 引脚 ${m[1]} 输出数值 ${m[2].trim()}`, 'action');
    m = codePart.match(/^delay\s*\(\s*([^\)]+)\)\s*;?$/);
    if (m) return block(`等待 ${m[1].trim()} 毫秒`, 'control');
    m = codePart.match(/^Serial\.begin\s*\(\s*([^\)]+)\)/);
    if (m) return block(`启动串口通信，波特率 ${m[1].trim()}`, 'action');
    m = codePart.match(/^Serial\.(print|println)\s*\((.*)\)\s*;?$/);
    if (m) return block(`向串口${m[1] === 'println' ? '输出并换行' : '输出'}：${m[2]}`, 'action');
    m = codePart.match(/^if\s*\(\s*digitalRead\(\s*([^()]+?)\s*\)\s*==\s*(HIGH|LOW)\s*\)\s*\{?$/);
    if (m) return block(`读取数字口 ${m[1]}，如果是${m[2] === 'HIGH' ? '高电平' : '低电平'}，执行下面的语句`, 'control');
    if (/^if\s*\(/.test(codePart)) return block('如果条件成立，执行相应代码；条件请查看原文', 'control');
    if (/^(?:}\s*)?else\b/.test(codePart)) return block('否则执行后面的代码；完整条件请查看原文', 'control');
    if (/^(for|while)\s*\(/.test(codePart)) return block('按照括号中的条件重复执行', 'control');
    if (/\banalogRead\s*\(/.test(codePart)) return block('读取模拟引脚数值，具体赋值请查看原文', 'action');
    if (/\bdigitalRead\s*\(/.test(codePart)) return block('读取数字引脚状态，具体用法请查看原文', 'action');
    if (/\btone\s*\(/.test(codePart)) return block('控制蜂鸣器发声，参数请查看原文', 'action');
    if (/^(const\s+)?(int|long|float|bool|unsigned|Servo)\b/.test(codePart)) return block('定义变量或常量，名称和数值见原代码', 'note');
    return block('其他程序语句：请对照原代码理解', 'other');
  });
}

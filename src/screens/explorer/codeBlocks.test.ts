// @vitest-environment node
import { describe, expect, it } from 'vitest';
import { explainCode } from './codeBlocks';

describe('中文积木讲解', () => {
  it('按原始行号解释常见指令，并保留代码', () => {
    const result = explainCode('void setup() {\n  pinMode(13, OUTPUT);\n}\nvoid loop() {\n  digitalWrite(13, HIGH);\n  delay(1000);\n}');
    expect(result.find(b => b.line === 2)?.text).toContain('引脚 13 为输出');
    expect(result.find(b => b.line === 5)?.text).toContain('高电平');
    expect(result.find(b => b.line === 6)?.text).toContain('1000 毫秒');
    expect(result.find(b => b.line === 5)?.source).toBe('digitalWrite(13, HIGH);');
  });
  it('不把复合语句误解成单一命令', () => {
    const result = explainCode('digitalWrite(9, HIGH); delay(100);');
    expect(result[0].kind).toBe('other');
    expect(result[0].text).toContain('多条语句');
  });
});

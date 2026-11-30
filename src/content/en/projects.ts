// Project explanations shown in the info card (English). Structured content lives here, one file per
// language; short UI strings live in src/i18n/en.ts.
import type { View } from '../../three/workbench/cameraViews';

export type Rich = (string | { code: string })[];
export type Icon = 'chip' | 'community' | 'bolt' | 'output' | 'resistor' | 'serial';
export type ProjectInfo = {
  title: string;
  overview: { text: string; points: { icon: Icon; text: Rich }[] };
  pinout: { subtitle: string; rows: { pin: string; color: string; to: string; does: string }[] };
  example: Rich[];
  specs: { label: string; value: string }[];
};

export const PROJECT_INFO: Record<Exclude<View, 'bench'>, ProjectInfo> = {
  board: {
    title: 'UNO R3 开发板',
    overview: {
      text: '这是一块可以编程的微控制器开发板，能够读取传感器，并控制灯光、电机和声音，是学习电子与编程的常用工具。',
      points: [
        { icon: 'chip', text: ['开源硬件：可以学习、研究和制作'] },
        { icon: 'community', text: ['拥有丰富的学习资料和实验案例'] },
        { icon: 'bolt', text: ['可通过 USB 或符合规格的外部电源供电'] },
      ],
    },
    pinout: {
      subtitle: '认识各组引脚的功能。',
      rows: [
        { pin: 'D0–D13', color: '#2563EB', to: '数字引脚排针', does: '读取或输出高低电平；带 ~ 的 3、5、6、9、10、11 号引脚支持 PWM。' },
        { pin: 'A0–A5', color: '#10B981', to: '模拟引脚排针', does: '默认参考电压为 5 V 时，可将 0–5 V 转换为 0–1023 的数值。' },
        { pin: '5V · 3.3V', color: '#E2483D', to: '电源引脚排针', does: '为外接元件供电。' },
        { pin: 'GND', color: '#2B2F38', to: '电源和数字引脚排针', does: '接地：为电流提供返回路径。' },
        { pin: 'VIN', color: '#F28C16', to: '电源引脚排针', does: '外部供电输入端，使用时请核对供电方式和电压。' },
        { pin: 'SDA · SCL', color: '#8B5CF6', to: '位于 AREF 附近（分别对应 A4、A5）', does: 'I²C 总线，可连接显示屏和传感器。' },
      ],
    },
    example: [
      ['在 ', { code: 'setup()' }, ' 中，', { code: 'pinMode(13, OUTPUT);' }, ' 将 13 号引脚设置为输出。'],
      [{ code: 'Serial.begin(9600);' }, ' 以 9600 波特率启动串口通信。'],
      [{ code: 'loop()' }, ' 循环设置 13 号引脚的高低电平、输出信息并等待。'],
      ['13 号引脚还连接板载 L 指示灯，因此无需额外接线也能观察闪烁。'],
    ],
    specs: [
      { label: '微控制器', value: 'ATmega328P' },
      { label: '时钟频率', value: '16 MHz' },
      { label: '工作电压', value: '5 V' },
      { label: '建议输入电压（电源插孔）', value: '7–12 V' },
      { label: '数字输入输出引脚', value: '14 个（其中 6 个支持 PWM）' },
      { label: '模拟输入引脚', value: '6' },
      { label: '闪存', value: '32 KB' },
      { label: 'SRAM', value: '2 KB' },
      { label: 'EEPROM', value: '1 KB' },
      { label: '每个引脚建议工作电流', value: '20 mA' },
    ],
  },
  circuit: {
    title: 'LED 闪烁实验',
    overview: {
      text: '在面包板上，将 13 号引脚、红色 LED 和 220 Ω 电阻连接成电路。程序交替输出高、低电平，中间暂停一段时间，就能让灯闪烁。',
      points: [
        { icon: 'output', text: ['使用数字输出函数 ', { code: 'digitalWrite()' }] },
        { icon: 'resistor', text: ['电阻限制电流，保护 LED'] },
        { icon: 'serial', text: ['使用串口输出函数记录每次变化：', { code: 'Serial.println()' }] },
      ],
    },
    pinout: {
      subtitle: '电路中各条导线的连接方式。',
      rows: [
        { pin: 'D13', color: '#F28C16', to: 'LED 正极（面包板第 8 列）', does: '程序交替设置该引脚为高电平和低电平。' },
        { pin: 'GND', color: '#2B2F38', to: '电阻 → LED 负极（第 14 列）', does: '电流通过这条连接返回开发板的 GND。' },
      ],
    },
    example: [
      [{ code: 'pinMode(13, OUTPUT);' }, ' 将 13 号引脚设置为输出模式。'],
      [{ code: 'digitalWrite(13, HIGH);' }, ' 输出高电平，电路接通时 LED 亮起。'],
      [{ code: 'delay(1000);' }, ' 等待一秒；随后输出 ', { code: 'LOW' }, '，使 LED 熄灭一秒。'],
      [{ code: 'Serial.println("LED on");' }, ' 在串口监视器中输出状态信息。'],
    ],
    specs: [
      { label: 'LED', value: '红色 5 mm，正向压降约 2.0 V' },
      { label: '电阻', value: '220 Ω（红、红、棕、金）' },
      { label: 'LED 电流', value: '≈ (5 − 2) ÷ 220 ≈ 14 mA' },
      { label: '13 号引脚电流', value: '建议 20 mA；绝对最大 40 mA' },
      { label: '闪烁节奏', value: '亮 1 秒，灭 1 秒' },
    ],
  },
};

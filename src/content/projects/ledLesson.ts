import { wire, type Project } from './types';

const led = { id: 'led1', type: 'led' as const, params: { color: 'red' }, at: { col: 12, row: 'd' as const } };
const resistor = { id: 'resistor1', type: 'resistor' as const, params: { ohms: 1000 }, at: { col: 8, row: 'b' as const } };
const ledWires = [wire('uno.D2', 'bb.8a'), wire('bb.13a', 'uno.GND', 'ground')];

export const LED_LESSON: Project[] = [
  {
    id: 'lesson-led-blink',
    title: '基础实验｜LED 灯闪烁',
    summary: '用 D2 控制一盏 LED，亮 1 秒、灭 1 秒。',
    about: 'D2 经 1 kΩ 电阻接 LED 长脚 A+，短脚 K− 接 GND。高电平亮、低电平灭。程序在 loop() 中反复执行这组动作。',
    learn: ['辨认长脚 A+ 与短脚 K−', '对应数字引脚、电平和 LED 状态', '用 delay() 控制持续时间'],
    tryIt: ['运行前预测一个完整周期的时长', '运行并观察两个周期', '只把亮灯后的等待改成 250 ms，记录亮、灭各持续多久'],
    build: {
      parts: [led, resistor],
      wires: ledWires,
      code: `void setup() {
  pinMode(2, OUTPUT);
}

void loop() {
  digitalWrite(2, HIGH);
  delay(1000);
  digitalWrite(2, LOW);
  delay(1000);
}`,
    },
  },
  {
    id: 'lesson-led-button',
    title: '变式实验｜按键控制 LED',
    summary: '保留 D2 灯路，加入 D3 按键输入，按住亮、松开灭。',
    about: '按键接在 D3 和 GND 之间，D3 使用内部上拉。松开时 D3 为 HIGH，LED 熄灭；按住时 D3 为 LOW，LED 点亮。D2 仍负责控制 LED 的高低电平。',
    learn: ['区分 D3 输入和 D2 输出', '解释上拉输入按下为 LOW 的原因', '改变输入与输出间的对应规则并验证'],
    tryIt: ['先预测松开、按住、再松开三种状态下的电平和灯效', '运行后在 3D 场景按住按键帽，再松开', '只对调输出的 HIGH 和 LOW，验证松开亮、按住灭'],
    build: {
      parts: [led, resistor, { id: 'button1', type: 'button', params: {}, at: { col: 19, row: 'e' } }],
      wires: [...ledWires, wire('uno.D3', 'bb.19a', 'data'), wire('bb.21a', 'uno.GND', 'ground')],
      code: `const int ledPin = 2;
const int buttonPin = 3;

void setup() {
  pinMode(ledPin, OUTPUT);
  pinMode(buttonPin, INPUT_PULLUP);
}

void loop() {
  if (digitalRead(buttonPin) == LOW) {
    digitalWrite(ledPin, HIGH);
  } else {
    digitalWrite(ledPin, LOW);
  }
}`,
    },
  },
];

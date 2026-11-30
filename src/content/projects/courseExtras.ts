import { BASICS } from './basics';
import { MORE } from './more';
import type { Project } from './types';

// 每个扩展实验都使用已经建立好的电路，并配备独立的程序和学习任务。
type CourseExercise = {
  id: string; base: string; title: string; summary: string; about: string;
  learn: string[]; tryIt: string[]; code: string;
};
const entries: CourseExercise[] = [
  { id:'course-heartbeat', base:'board', title:'板载灯心跳', summary:'用两次短闪模拟心跳。', about:'无需额外接线，让 UNO 板载 L 灯按“短闪、短闪、暂停”的节奏循环。', learn:['认识输出与延时','按顺序组织指令'], tryIt:['运行程序观察 L 灯','改变两次短闪的间隔'], code:`void setup() { pinMode(LED_BUILTIN, OUTPUT); }
void loop() {
  digitalWrite(LED_BUILTIN, HIGH); delay(100);
  digitalWrite(LED_BUILTIN, LOW); delay(150);
  digitalWrite(LED_BUILTIN, HIGH); delay(100);
  digitalWrite(LED_BUILTIN, LOW); delay(800);
}` },
  { id:'course-sos', base:'blink', title:'LED 求救信号', summary:'让 LED 发出三短三长三短。', about:'利用同一盏 LED 和不同等待时间，制作重复的 SOS 闪光节奏。', learn:['使用函数减少重复','利用循环组织节奏'], tryIt:['数一数短闪和长闪的次数','尝试设计属于自己的灯光密码'], code:`const int LED=13;
void flash(int duration) { digitalWrite(LED,HIGH); delay(duration); digitalWrite(LED,LOW); delay(180); }
void setup() { pinMode(LED,OUTPUT); }
void loop() { for(int i=0;i<3;i++) flash(150); delay(300); for(int i=0;i<3;i++) flash(450); delay(300); for(int i=0;i<3;i++) flash(150); delay(1500); }` },
  { id:'course-breathe', base:'knob', title:'LED 呼吸灯', summary:'用 PWM 让灯光渐亮渐暗。', about:'使用已连接至 D9 的 LED，逐步改变 PWM 数值，形成呼吸效果；旋钮在本实验中暂不使用。', learn:['认识 PWM 与亮度','使用循环递增和递减'], tryIt:['运行并观察亮度变化','调整每一步的等待时间'], code:`const int LED=9;
void setup() { pinMode(LED,OUTPUT); }
void loop() { for(int v=0;v<=255;v+=5) { analogWrite(LED,v); delay(25); } for(int v=255;v>=0;v-=5) { analogWrite(LED,v); delay(25); } }` },
  { id:'course-button-toggle', base:'button', title:'按钮切换台灯', summary:'按一次亮灯，再按一次灭灯。', about:'按键输入接 D2，通过识别一次完整的按下动作切换 D13 灯的状态。', learn:['状态变量','按键消抖与按下沿'], tryIt:['短按按钮切换灯光','长按按钮，观察不会反复切换'], code:`const int BUTTON=2, LED=13; bool light=false; int previous=LOW;
void setup() { pinMode(BUTTON,INPUT); pinMode(LED,OUTPUT); }
void loop() { int now=digitalRead(BUTTON); if(now==HIGH && previous==LOW) { delay(30); if(digitalRead(BUTTON)==HIGH) { light=!light; digitalWrite(LED,light?HIGH:LOW); } } previous=now; delay(10); }` },
  { id:'course-counter', base:'button', title:'按钮计数器', summary:'每按一次，在串口显示一次计数。', about:'使用按钮产生输入，计数并通过串口显示；D13 灯与按键同步亮灭。', learn:['变量累计','串口监视器','按键去抖'], tryIt:['打开串口监视器并点击按钮','把代码改为每按五次清零'], code:`const int BUTTON=2, LED=13; int last=LOW; long count=0;
void setup() { pinMode(BUTTON,INPUT); pinMode(LED,OUTPUT); Serial.begin(9600); }
void loop() { int now=digitalRead(BUTTON); digitalWrite(LED,now); if(now==HIGH && last==LOW) { delay(30); if(digitalRead(BUTTON)==HIGH) { count++; Serial.print("Count: "); Serial.println(count); } } last=now; delay(10); }` },
  { id:'course-knob-speed', base:'knob', title:'旋钮控制闪烁速度', summary:'转动电位器，改变闪烁节奏。', about:'A0 读取电位器，将读数映射成等待时间，控制 D9 灯的闪烁快慢。', learn:['模拟输入','map() 数值映射'], tryIt:['旋转电位器比较快慢','修改最长和最短等待时间'], code:`const int LED=9;
void setup() { pinMode(LED,OUTPUT); Serial.begin(9600); }
void loop() { int v=analogRead(A0); int t=map(v,0,1023,100,1000); Serial.println(t); digitalWrite(LED,HIGH); delay(t); digitalWrite(LED,LOW); delay(t); }` },
  { id:'course-five-bright', base:'knob', title:'五级亮度调节', summary:'旋钮控制五档 LED 亮度。', about:'把电位器读数分为五个区间，输出 0、64、128、192、255 五个 PWM 值。', learn:['将连续数值划分为区间','PWM 数值与亮度'], tryIt:['旋转旋钮观察五档变化','在串口查看当前档位和 PWM'], code:`const int LED=9; const int levels[5]={0,64,128,192,255};
void setup() { pinMode(LED,OUTPUT); Serial.begin(9600); }
void loop() { int level=analogRead(A0)/205; if(level>4) level=4; analogWrite(LED,levels[level]); Serial.print("level "); Serial.print(level+1); Serial.print(" PWM "); Serial.println(levels[level]); delay(150); }` },
  { id:'course-rgb-moods', base:'rgb', title:'RGB 情绪灯', summary:'三种灯光颜色轮流变化。', about:'分别调整红、绿、蓝通道的 PWM，创建宁静、活力和温暖三种颜色。', learn:['RGB 三通道混色','使用函数封装'], tryIt:['观察三种配色','尝试修改 RGB 数值创造新颜色'], code:`void color(int r,int g,int b) { analogWrite(9,r); analogWrite(10,g); analogWrite(11,b); }
void setup() { }
void loop() { color(0,80,255); delay(2000); color(255,20,60); delay(2000); color(255,130,0); delay(2000); }` },
  { id:'course-light-alarm', base:'night-light', title:'光线触发提醒', summary:'光线变暗时让灯闪烁。', about:'读取 A0 的光敏电阻分压信号，低于阈值时 D9 灯闪烁，亮光下熄灭。', learn:['光敏电阻与分压','条件判断和阈值'], tryIt:['改变场景光照','调整阈值，比较触发条件'], code:`const int LED=9; const int threshold=400;
void setup() { pinMode(LED,OUTPUT); Serial.begin(9600); }
void loop() { int light=analogRead(A0); Serial.println(light); if(light<threshold) { digitalWrite(LED,HIGH); delay(200); digitalWrite(LED,LOW); delay(200); } else { digitalWrite(LED,LOW); delay(100); } }` },
  { id:'course-music', base:'tune', title:'创作一段旋律', summary:'修改音符，制作自己的提示音。', about:'用数组保存音符频率，按顺序控制 D8 上的蜂鸣器播放。', learn:['数组与循环','频率决定音高'], tryIt:['打开声音并运行','修改数组中的频率和播放时长'], code:`const int notes[]={262,294,330,349,392,440,494,523};
void setup() { }
void loop() { for(int i=0;i<8;i++) { tone(8,notes[i],250); delay(300); } noTone(8); delay(1000); }` },
  { id:'course-distance-zones', base:'distance', title:'距离分区播报', summary:'用串口区分远、中、近。', about:'超声波模块测量障碍物距离，串口显示距离和相应区间。', learn:['超声波测距','多条件判断','串口输出'], tryIt:['拖动障碍物改变距离','修改远近分界值'], code:`const int TRIG=9,ECHO=10;
void setup() { pinMode(TRIG,OUTPUT); pinMode(ECHO,INPUT); Serial.begin(9600); }
void loop() { digitalWrite(TRIG,LOW); delayMicroseconds(2); digitalWrite(TRIG,HIGH); delayMicroseconds(10); digitalWrite(TRIG,LOW); long us=pulseIn(ECHO,HIGH,30000); if(us==0) { Serial.println("No echo"); } else { long cm=us/58; Serial.print(cm); Serial.print(" cm: "); if(cm<15) Serial.println("NEAR"); else if(cm<40) Serial.println("MIDDLE"); else Serial.println("FAR"); } delay(200); }` },
  { id:'course-servo-positions', base:'servo', title:'舵机定点转动', summary:'让舵机依次停在三个角度。', about:'通过舵机控制信号，让指针依次转到 0°、90°、180° 并停留。', learn:['使用 Servo 库','舵机位置控制'], tryIt:['观察三个位置','调整停留时间和角度'], code:`#include <Servo.h>
Servo arm;
void setup() { arm.attach(9); }
void loop() { arm.write(0); delay(1000); arm.write(90); delay(1000); arm.write(180); delay(1000); }` },
  { id:'course-fan-levels', base:'motor', title:'风扇三档调速', summary:'利用 PWM 依次切换风扇转速。', about:'Arduino 通过晶体管驱动电机，在低速、中速、高速和停止之间切换。', learn:['PWM 控制电机转速','驱动电路与续流二极管'], tryIt:['观察风扇的转速变化','更改各档 PWM 值和运行时间'], code:`const int MOTOR=6;
void setup() { pinMode(MOTOR,OUTPUT); }
void loop() { analogWrite(MOTOR,100); delay(2000); analogWrite(MOTOR,180); delay(2000); analogWrite(MOTOR,255); delay(2000); analogWrite(MOTOR,0); delay(2000); }` },
  { id:'course-temp-alarm', base:'thermostat', title:'温度控制风扇', summary:'高温开风扇，降温后停止。', about:'读取 TMP36 温度；温度高于 30 °C 开风扇，低于 27 °C 关闭，两个阈值减少反复切换。', learn:['模拟值换算温度','双阈值控制','电机驱动'], tryIt:['在传感器窗口改变温度','调整开启与关闭温度'], code:`const int FAN=6; bool running=false;
void setup() { pinMode(FAN,OUTPUT); Serial.begin(9600); }
void loop() { float c=(analogRead(A0)*5.0/1023.0-0.5)*100.0; if(c>30) running=true; if(c<27) running=false; analogWrite(FAN,running?220:0); Serial.print("C: "); Serial.println(c); delay(300); }` },
  { id:'course-parking', base:'parking', title:'停车雷达：闪灯警示', summary:'越靠近障碍物，红灯闪烁越快。', about:'超声波测距后分级控制红黄绿灯：近距离时红灯闪烁，并随距离缩短而加快。无回波时熄灭所有灯。', learn:['传感器输入与多路输出','多区间判断','综合调试'], tryIt:['拖动障碍物观察灯光与闪烁速度','修改触发距离和闪烁速度'], code:`const int TRIG=9,ECHO=10,RED=4,YELLOW=3,GREEN=2;
void setup() { pinMode(TRIG,OUTPUT); pinMode(ECHO,INPUT); pinMode(RED,OUTPUT); pinMode(YELLOW,OUTPUT); pinMode(GREEN,OUTPUT); Serial.begin(9600); }
void loop() { digitalWrite(TRIG,LOW); delayMicroseconds(2); digitalWrite(TRIG,HIGH); delayMicroseconds(10); digitalWrite(TRIG,LOW); long us=pulseIn(ECHO,HIGH,30000); if(us==0) { digitalWrite(RED,LOW); digitalWrite(YELLOW,LOW); digitalWrite(GREEN,LOW); Serial.println("No echo"); delay(100); return; } long cm=us/58; Serial.println(cm); digitalWrite(GREEN,cm>40); digitalWrite(YELLOW,cm>20 && cm<=40); if(cm<=20) { int t=constrain(cm*20,80,400); digitalWrite(RED,HIGH); delay(t); digitalWrite(RED,LOW); delay(t); } else { digitalWrite(RED,LOW); delay(100); } }` },
];

const sources = [...BASICS, ...MORE];
export const COURSE_EXTRAS: Project[] = entries.map(({base, code, ...p}) => {
  const source = sources.find((item) => item.id === base);
  if (!source) throw new Error(`Missing project: ${base}`);
  return { ...p, build: { ...source.build, code: code || source.build.code } };
});

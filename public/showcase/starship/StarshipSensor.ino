// HC-SR04: VCC -> 5V, GND -> GND, TRIG -> D9, ECHO -> D10
const int trigPin = 9, echoPin = 10;
void setup() { Serial.begin(115200); pinMode(trigPin, OUTPUT); pinMode(echoPin, INPUT); digitalWrite(trigPin, LOW); }
void loop() {
  digitalWrite(trigPin, LOW); delayMicroseconds(2);
  digitalWrite(trigPin, HIGH); delayMicroseconds(10); digitalWrite(trigPin, LOW);
  unsigned long duration = pulseIn(echoPin, HIGH, 25000UL);
  if (duration == 0) Serial.println(-1);
  else { float cm = duration * 0.0343f / 2.0f; if (cm < 2 || cm > 200) Serial.println(-1); else Serial.println(cm, 1); }
  delay(60);
}

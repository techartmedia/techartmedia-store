import {
  Cpu, Layers, Radio, Cable, Gauge, Monitor, Wrench, CircuitBoard,
  Box, Terminal, CircuitBoard as ArduinoIcon, Flame
} from 'lucide-react';

export const ALL_CATEGORIES = [
  { name: 'Adaptor & SMPS', subs: ['Hi-Link Modules', 'MEAN WELL SMPS'] },
  { name: 'Arduino', subs: ['Arduino Boards'] },
  { name: 'Batteries & Battery Holders', subs: ['Li-Ion Cells'] },
  { name: 'Capacitors', subs: ['SMD Ceramic Caps'] },
  { name: 'Connectors & Cables', subs: ['Pin Headers', 'Jumper Wires'] },
  { name: 'Diodes & Transistors', subs: ['Switching Diodes'] },
  { name: 'Drones & Quadcopters', subs: ['BLDC Motors'] },
  { name: 'Enclosures, Cabinets & Boxes', subs: ['IP65 Enclosures'] },
  { name: 'Hardware', subs: ['AC & DC Fans'] },
  { name: 'IoT (Internet of Things)', subs: ['Wi-Fi Boards'] },
  { name: 'LCD, LED & Displays', subs: ['OLED Displays', 'Alphanumeric Displays'] },
  { name: 'Microcontrollers', subs: ['ESP32', 'ATmega', 'STM32', 'Arduino UNO'] },
  { name: 'Modules', subs: ['Motor Driver Modules', 'Relay & MOSFET Modules', 'Wireless / Bluetooth'] },
  { name: 'Motors', subs: ['Servo Motors', 'Stepper Motors'] },
  { name: 'PCB', subs: ['General Purpose PCB'] },
  { name: 'Power & Regulators', subs: ['Buck Converters'] },
  { name: 'Programmers', subs: ['ARM / AVR Programmers'] },
  { name: 'Resistors', subs: ['SMD Resistors'] },
  { name: 'Sensors', subs: ['Temperature & Humidity', 'Proximity & Distance', 'Direction & Motion'] },
  { name: 'Single Board Computers (SBC)', subs: ['Raspberry Pi'] },
  { name: 'Soldering Accessories', subs: ['Soldering Irons'] }
];

export const FEATURED_TILES = [
  { name: 'Microcontrollers', match: ['Microcontrollers'], icon: Cpu },
  { name: 'Modules', match: ['Modules'], icon: Layers },
  { name: 'Sensors', match: ['Sensors'], icon: Radio },
  { name: 'Connectors & Cables', match: ['Connectors & Cables'], icon: Cable },
  { name: 'Adaptor & SMPS', match: ['Adaptor & SMPS'], icon: Gauge },
  { name: 'LCD, LED & Displays', match: ['LCD, LED & Displays'], icon: Monitor },
  { name: 'Hardware', match: ['Hardware'], icon: Wrench },
  { name: 'PCB', match: ['PCB'], icon: CircuitBoard },
  { name: 'Enclosures, Cabinets & Boxes', match: ['Enclosures, Cabinets & Boxes'], icon: Box },
  { name: 'Programmers', match: ['Programmers'], icon: Terminal },
  { name: 'Arduino', match: ['Arduino'], icon: ArduinoIcon },
  { name: 'Soldering Accessories', match: ['Soldering Accessories'], icon: Flame }
];

export const INFO_PAGES = {
  faq: {
    title: 'Frequently Asked Questions',
    sections: [
      { q: 'Do I receive a GST tax invoice with my order?', a: 'Yes. Every order placed on TechArtMedia Electronics includes a compliant GST tax invoice. You can enter your 15-digit GSTIN during Checkout Step 2 to claim Input Tax Credit.' },
      { q: 'How fast are orders dispatched?', a: 'In-stock components are packed in anti-static ESD bags and dispatched within 1–2 business days (Mon–Sat). Delivery across India typically takes 2–6 business days.' },
      { q: 'What payment methods are accepted?', a: 'We accept UPI (8087084597@ptsbi via GPay, PhonePe, Paytm, BHIM), Credit/Debit Cards, Net Banking, NEFT/RTGS/IMPS, and Pay on Delivery for eligible orders.' },
      { q: 'How do I request bulk or BOM pricing?', a: 'Reach out via phone or WhatsApp with your Bill of Materials (MPN, quantity, and target delivery date) for volume discounts.' }
    ]
  },
  about: {
    title: 'About TechArtMedia Electronics',
    sections: [
      { q: 'Who We Are', a: 'TechArtMedia Electronics is an Indian electronic components supplier serving embedded engineers, makers, students, R&D labs, and OEM manufacturers.' },
      { q: 'Quality & ESD Handling', a: 'Every microcontroller, sensor, passive component, and power module is stored in moisture-controlled, ESD-safe racks and inspected before dispatch.' }
    ]
  },
  shipping: {
    title: 'Shipping & Return Policy',
    sections: [
      { q: 'Shipping Partners & Charges', a: 'We ship pan-India via DTDC, Delhivery, BlueDart, and India Post. Standard courier is ₹60 and FREE on orders above ₹1,500. Express air courier is ₹140.' },
      { q: 'Returns & Damaged Items', a: 'If you receive a wrong or transit-damaged item, contact us within 48 hours of delivery with unboxing photos and your invoice number for a quick replacement.' }
    ]
  },
  payment: {
    title: 'Payment Information',
    sections: [
      { q: 'UPI Instant Checkout', a: 'Scan our verified merchant QR or pay directly to UPI ID 8087084597@ptsbi and enter your 12-digit UTR reference at checkout.' },
      { q: 'Bank Transfer & Cards', a: 'We also support Credit/Debit cards and NEFT/RTGS/IMPS transfers for B2B purchase orders.' }
    ]
  },
  privacy: {
    title: 'Privacy Policy & Terms',
    sections: [
      { q: 'Data Privacy', a: 'Customer contact details, GSTIN, and shipping addresses are used solely for order fulfillment, GST invoicing, and courier tracking.' },
      { q: 'Warranty & Usage', a: 'Electronic components are tested prior to dispatch. Ensure proper voltage polarity and ESD precautions during prototyping.' }
    ]
  }
};

export const RESOURCE_PAGES = {
  projects: {
    title: 'Engineering Projects',
    sections: [
      { q: 'Wi-Fi Environmental Monitor (ESP32 + BME280 + OLED)', a: 'Connect BME280 and SSD1306 0.96" OLED on I2C (GPIO 21 SDA, GPIO 22 SCL) to log temperature, humidity, and barometric pressure over MQTT.' },
      { q: '2-Axis Stepper CNC Controller (Arduino Mega + NEMA 17)', a: 'Use Arduino Mega 2560 with A4988/L298N drivers and 12V 3A SMPS for precision motion control.' }
    ]
  },
  tutorials: {
    title: 'Hardware Tutorials',
    sections: [
      { q: 'How to Read 0603 SMD Resistor Codes', a: '3-digit codes use two significant digits followed by a multiplier (e.g., 103 = 10 × 10³ Ω = 10kΩ). 4-digit codes (e.g., 1002) indicate 1% precision.' },
      { q: 'Selecting Buck Regulators (LM2596 vs Hi-Link)', a: 'Use LM2596 DC-DC modules for stepping down 12V–24V DC rails, and Hi-Link HLK-PM01 for isolated 230V AC to 5V DC conversion.' }
    ]
  },
  codelibrary: {
    title: 'Code Library & Pinouts',
    sections: [
      { q: 'I2C Scanner Sketch (Arduino / ESP32)', a: 'Use Wire.beginTransmission(addr) from 0x01 to 0x7F at 100kHz to verify OLED (0x3C) and BME280 (0x76/0x77) wiring.' },
      { q: 'STM32 SWD Flashing with ST-Link V2', a: 'Connect SWDIO, SWCLK, GND, and 3.3V from ST-Link V2 to STM32F103C8T6 and flash via STM32CubeProgrammer.' }
    ]
  },
  blog: {
    title: 'TechArtMedia Engineering Blog',
    sections: [
      { q: 'Designing ESD-Safe Prototypes in 2026', a: 'Best practices for decoupling 100nF X7R MLCCs close to MCU VCC pins and routing clean ground planes on 2-layer FR4 PCBs.' }
    ]
  }
};

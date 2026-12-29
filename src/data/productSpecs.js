const SKU_DETAILS = {
  'ARD001': {
    description: 'The Arduino UNO R3 SMD is a versatile 8-bit microcontroller development board built around the surface-mount ATmega328P-AU MCU. It is ideal for rapid prototyping, embedded learning, robotics, and automation projects with full Arduino IDE compatibility.',
    features: [
      'Surface-mount ATmega328P-AU microcontroller running at 16 MHz',
      'CH340G / ATmega16U2 USB-to-Serial interface for plug-and-play programming',
      '14 digital I/O pins (6 PWM outputs) and 6 analog input channels',
      'Onboard 5V and 3.3V voltage regulators with DC barrel jack (7V–12V input)',
      'Resettable polyfuse for USB overcurrent protection and ICSP header'
    ],
    specs: [
      ['Microcontroller', 'ATmega328P (SMD)'],
      ['Operating Voltage', '5V DC'],
      ['Input Voltage (Recommended)', '7V – 12V DC'],
      ['Digital I/O Pins', '14 (6 PWM)'],
      ['Analog Input Pins', '6 (10-bit ADC)'],
      ['Flash / SRAM / EEPROM', '32 KB / 2 KB / 1 KB'],
      ['Clock Speed', '16 MHz']
    ],
    packageIncludes: ['1 × Arduino UNO R3 SMD Development Board (Anti-static ESD packed)']
  },
  'EL-MCU-001': {
    description: 'The ESP32-WROOM-32E is a powerful dual-core Wi-Fi and Bluetooth/BLE MCU module engineered for smart home, industrial IoT, telemetry, and wireless sensor applications.',
    features: [
      'Dual-core Xtensa 32-bit LX6 microprocessor up to 240 MHz',
      'Integrated 2.4 GHz Wi-Fi (802.11 b/g/n) and Bluetooth v4.2 BR/EDR + BLE',
      '4 MB SPI Flash memory with onboard PCB trace antenna',
      'Rich peripheral set: SPI, I2C, I2S, UART, PWM, ADC, DAC, and Touch sensors',
      'Ultra-low-power deep-sleep modes for battery-operated IoT nodes'
    ],
    specs: [
      ['MCU Core', 'Dual-Core Xtensa LX6 @ 240 MHz'],
      ['Operating Voltage', '3.0V – 3.6V DC'],
      ['Flash Memory', '4 MB SPI Flash'],
      ['Wireless', 'Wi-Fi 802.11 b/g/n + Bluetooth / BLE'],
      ['Package', 'SMD Shielded Module (38-pin)']
    ],
    packageIncludes: ['1 × ESP32-WROOM-32E Wi-Fi + BLE Module (ESD Safe Pack)']
  },
  'EL-MCU-002': {
    description: 'The ATmega328P-PU is a classic 8-bit AVR RISC-based microcontroller in a breadboard-friendly 28-pin DIP package, widely used in standalone Arduino-compatible circuits.',
    features: [
      'High-performance, low-power Microchip 8-bit AVR RISC architecture',
      '32 KB in-system self-programmable Flash with 2 KB SRAM & 1 KB EEPROM',
      '23 programmable I/O lines with 6-channel 10-bit ADC',
      '28-pin DIP through-hole package for easy socket or breadboard mounting'
    ],
    specs: [
      ['Architecture', '8-bit AVR RISC'],
      ['Operating Voltage', '1.8V – 5.5V'],
      ['Max Clock Speed', '20 MHz'],
      ['Program Memory', '32 KB Flash'],
      ['Package', 'DIP-28']
    ],
    packageIncludes: ['1 × ATmega328P-PU DIP-28 Microcontroller IC']
  },
  'EL-MCU-003': {
    description: 'The STM32F103C8T6 "Blue Pill" is a compact 32-bit ARM Cortex-M3 development board offering high processing speed, 72 MHz clock, and extensive timer/communication peripherals.',
    features: [
      '32-bit ARM Cortex-M3 CPU core running up to 72 MHz',
      '64 KB Flash memory and 20 KB SRAM',
      '37 GPIO pins with 12-bit ADCs, CAN, USB 2.0, 3× USART, 2× I2C, 2× SPI',
      'SWD 4-pin debug header compatible with ST-Link V2'
    ],
    specs: [
      ['MCU', 'STM32F103C8T6 (ARM Cortex-M3)'],
      ['Operating Voltage', '3.3V Logic (5V via USB)'],
      ['Clock Frequency', '72 MHz'],
      ['Flash / RAM', '64 KB / 20 KB'],
      ['Interfaces', 'USB, CAN, SPI, I2C, USART, SWD']
    ],
    packageIncludes: ['1 × STM32F103C8T6 Blue Pill Board', '2 × Male Pin Header Strips (Unassembled)']
  },
  'EL-RES-001': {
    description: 'Precision 10 kΩ 1% tolerance 0603 surface-mount thick-film chip resistor for pull-ups, voltage dividers, and general-purpose PCB assemblies.',
    features: [
      'Tight ±1% resistance tolerance for accurate analog & digital biasing',
      'Compact 0603 (1608 metric) SMD footprint',
      'RoHS compliant, moisture-resistant overcoat'
    ],
    specs: [
      ['Resistance', '10 kΩ (Marking: 103 / 1002)'],
      ['Tolerance', '±1%'],
      ['Power Rating', '0.1 W (1/10 W)'],
      ['Package', '0603 SMD']
    ],
    packageIncludes: ['1 × 10kΩ 1% 0603 SMD Resistor (Cut-tape / ESD Strip)']
  },
  'EL-CAP-001': {
    description: '100 nF (0.1 µF) 50V X7R multilayer ceramic chip capacitor (MLCC) in 0603 SMD package, essential for IC power-rail decoupling and noise filtering.',
    features: [
      'Temperature-stable X7R dielectric (-55°C to +125°C)',
      'Low ESR/ESL for high-frequency decoupling near MCU VCC pins',
      'Compact 0603 SMD footprint'
    ],
    specs: [
      ['Capacitance', '100 nF (0.1 µF)'],
      ['Rated Voltage', '50V DC'],
      ['Dielectric', 'X7R'],
      ['Package', '0603 SMD']
    ],
    packageIncludes: ['1 × 100nF 50V X7R 0603 SMD Ceramic Capacitor']
  },
  'EL-PWR-001': {
    description: 'LM2596S-ADJ is a 150 kHz monolithic step-down (buck) switching voltage regulator capable of driving up to 3A load with excellent line and load regulation.',
    features: [
      'Adjustable output voltage from 1.23V to 37V',
      'Guaranteed 3A continuous output current capability',
      'Thermal shutdown and current-limit protection built in',
      'High efficiency compared to linear regulators'
    ],
    specs: [
      ['Input Voltage', '4.5V – 40V DC'],
      ['Output Voltage', '1.23V – 37V (Adjustable)'],
      ['Output Current', 'Up to 3A'],
      ['Switching Frequency', '150 kHz'],
      ['Package', 'TO-263-5 (D²PAK)']
    ],
    packageIncludes: ['1 × LM2596S-ADJ Buck Converter IC (TO-263)']
  },
  'EL-SEN-001': {
    description: 'Bosch BME280 breakout module measuring barometric pressure, relative humidity, and ambient temperature over I2C or SPI with low power consumption.',
    features: [
      '3-in-1 environmental sensing: Temperature, Humidity & Pressure',
      'Selectable I2C (0x76 / 0x77) and SPI digital interfaces',
      'High accuracy with fast response time and low current draw'
    ],
    specs: [
      ['Supply Voltage', '1.8V – 3.3V / 5V (with onboard regulator)'],
      ['Temperature Range', '-40°C to +85°C (±1°C)'],
      ['Humidity Range', '0 – 100% RH (±3%)'],
      ['Pressure Range', '300 – 1100 hPa'],
      ['Interface', 'I2C / SPI']
    ],
    packageIncludes: ['1 × BME280 Sensor Breakout Module', '1 × 4/6-Pin Male Header']
  },
  'EL-DSP-001': {
    description: 'Crisp 0.96-inch 128×64 pixel self-illuminating OLED graphic display using the SSD1306 controller over a 2-wire I2C interface.',
    features: [
      'High-contrast 128×64 resolution requiring no backlight',
      'Simple 4-pin I2C connection (VCC, GND, SCL, SDA)',
      'Wide viewing angle (>160°) and ultra-low power consumption'
    ],
    specs: [
      ['Screen Size', '0.96 inch'],
      ['Resolution', '128 × 64 pixels'],
      ['Driver IC', 'SSD1306'],
      ['Operating Voltage', '3.3V – 5V DC'],
      ['Interface', 'I2C (Default 0x3C)']
    ],
    packageIncludes: ['1 × 0.96" I2C OLED Display Module (128×64)']
  },
  'EL-CON-001': {
    description: 'Standard 40-pin single-row 2.54mm pitch male breakaway pin header strip for PCBs, Arduino shields, and breadboards.',
    features: [
      'Snappable to any desired pin count (1×2, 1×4, 1×8, etc.)',
      'Standard 2.54mm (0.1") breadboard & perfboard pitch',
      'Gold/tin-plated square pins for reliable contact'
    ],
    specs: [
      ['Pin Count', '40 Pins (1×40 Single Row)'],
      ['Pitch', '2.54 mm (0.1 inch)'],
      ['Orientation', 'Straight Male'],
      ['Current Rating', '3A per pin']
    ],
    packageIncludes: ['1 × 40-Pin 2.54mm Male Breakaway Header Strip']
  },
  'EL-DIO-001': {
    description: '1N4148 high-speed switching signal diode (100V, 200mA) for fast logic switching, reverse-polarity protection, and signal clipping.',
    features: [
      'Fast reverse recovery time (4 ns)',
      'High conductance and low leakage current',
      'Compact axial / SMD package'
    ],
    specs: [
      ['Max Reverse Voltage', '100V'],
      ['Average Forward Current', '200 mA'],
      ['Reverse Recovery Time', '4 ns'],
      ['Forward Voltage Drop', '~1.0V @ 10mA']
    ],
    packageIncludes: ['1 × 1N4148 Fast Switching Diode']
  }
};

export function getProductDetails(product) {
  if (!product) return null;
  const preset = SKU_DETAILS[product.sku];
  if (preset) return preset;

  const pkg = product.package_type || product.category || 'Standard';
  const mfr = product.manufacturer || 'TechBasket Verified';

  return {
    description:
      product.notes ||
      `${product.name} is a quality-tested electronic component in the ${product.category} category, suitable for prototyping, R&D, educational labs, and production assemblies.`,
    features: [
      `Genuine ${product.name} stocked in ESD-safe warehouse racks`,
      `Standard ${pkg} form factor for easy integration`,
      `Compatible with Arduino, ESP32, STM32, and Raspberry Pi ecosystems`,
      `Inspected prior to dispatch with compliant GST billing`
    ],
    specs: [
      ['SKU', product.sku],
      ['MPN', product.mpn || product.sku],
      ['Category', product.category],
      ['Manufacturer', mfr],
      ['Package / Type', pkg],
      ['Unit', product.unit || 'pcs'],
      ['GST Rate', `${product.tax_rate ?? 18}%`]
    ],
    packageIncludes: [`1 × ${product.name} (Anti-static ESD protective packing)`]
  };
}

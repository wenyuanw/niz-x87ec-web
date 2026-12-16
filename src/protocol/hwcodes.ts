import type { HwCodeDef, KeyBinding, KeyCategory, KeymapData } from './types';

const defs: HwCodeDef[] = [
  // Standard & Modifier Keys (0x01..0x4A, 0x4E..0x6B, 0xCC)
  { hwcode: 0x01, code: 'ESC', shortLabel: 'Esc', label: 'ESC', zhLabel: 'Esc', category: 'standard', domCode: 'Escape' },
  { hwcode: 0x02, code: 'F1', shortLabel: 'F1', label: 'F1', zhLabel: 'F1', category: 'standard', domCode: 'F1' },
  { hwcode: 0x03, code: 'F2', shortLabel: 'F2', label: 'F2', zhLabel: 'F2', category: 'standard', domCode: 'F2' },
  { hwcode: 0x04, code: 'F3', shortLabel: 'F3', label: 'F3', zhLabel: 'F3', category: 'standard', domCode: 'F3' },
  { hwcode: 0x05, code: 'F4', shortLabel: 'F4', label: 'F4', zhLabel: 'F4', category: 'standard', domCode: 'F4' },
  { hwcode: 0x06, code: 'F5', shortLabel: 'F5', label: 'F5', zhLabel: 'F5', category: 'standard', domCode: 'F5' },
  { hwcode: 0x07, code: 'F6', shortLabel: 'F6', label: 'F6', zhLabel: 'F6', category: 'standard', domCode: 'F6' },
  { hwcode: 0x08, code: 'F7', shortLabel: 'F7', label: 'F7', zhLabel: 'F7', category: 'standard', domCode: 'F7' },
  { hwcode: 0x09, code: 'F8', shortLabel: 'F8', label: 'F8', zhLabel: 'F8', category: 'standard', domCode: 'F8' },
  { hwcode: 0x0a, code: 'F9', shortLabel: 'F9', label: 'F9', zhLabel: 'F9', category: 'standard', domCode: 'F9' },
  { hwcode: 0x0b, code: 'F10', shortLabel: 'F10', label: 'F10', zhLabel: 'F10', category: 'standard', domCode: 'F10' },
  { hwcode: 0x0c, code: 'F11', shortLabel: 'F11', label: 'F11', zhLabel: 'F11', category: 'standard', domCode: 'F11' },
  { hwcode: 0x0d, code: 'F12', shortLabel: 'F12', label: 'F12', zhLabel: 'F12', category: 'standard', domCode: 'F12' },

  { hwcode: 0x0e, code: 'GRV', shortLabel: '`~', label: '`', zhLabel: '` ~', category: 'standard', domCode: 'Backquote' },
  { hwcode: 0x0f, code: '1', shortLabel: '1', label: '1', zhLabel: '1 !', category: 'standard', domCode: 'Digit1' },
  { hwcode: 0x10, code: '2', shortLabel: '2', label: '2', zhLabel: '2 @', category: 'standard', domCode: 'Digit2' },
  { hwcode: 0x11, code: '3', shortLabel: '3', label: '3', zhLabel: '3 #', category: 'standard', domCode: 'Digit3' },
  { hwcode: 0x12, code: '4', shortLabel: '4', label: '4', zhLabel: '4 $', category: 'standard', domCode: 'Digit4' },
  { hwcode: 0x13, code: '5', shortLabel: '5', label: '5', zhLabel: '5 %', category: 'standard', domCode: 'Digit5' },
  { hwcode: 0x14, code: '6', shortLabel: '6', label: '6', zhLabel: '6 ^', category: 'standard', domCode: 'Digit6' },
  { hwcode: 0x15, code: '7', shortLabel: '7', label: '7', zhLabel: '7 &', category: 'standard', domCode: 'Digit7' },
  { hwcode: 0x16, code: '8', shortLabel: '8', label: '8', zhLabel: '8 *', category: 'standard', domCode: 'Digit8' },
  { hwcode: 0x17, code: '9', shortLabel: '9', label: '9', zhLabel: '9 (', category: 'standard', domCode: 'Digit9' },
  { hwcode: 0x18, code: '0', shortLabel: '0', label: '0', zhLabel: '0 )', category: 'standard', domCode: 'Digit0' },
  { hwcode: 0x19, code: 'MINS', shortLabel: '-_', label: '-', zhLabel: '- _', category: 'standard', domCode: 'Minus' },
  { hwcode: 0x1a, code: 'EQL', shortLabel: '=+', label: '=', zhLabel: '= +', category: 'standard', domCode: 'Equal' },
  { hwcode: 0x1b, code: 'BSPC', shortLabel: 'Bksp', label: 'BACKSPACE', zhLabel: 'BackSpace 退格', category: 'standard', domCode: 'Backspace' },

  { hwcode: 0x1c, code: 'TAB', shortLabel: 'Tab', label: 'TAB', zhLabel: 'Tab', category: 'standard', domCode: 'Tab' },
  { hwcode: 0x1d, code: 'Q', shortLabel: 'Q', label: 'Q', zhLabel: 'Q', category: 'standard', domCode: 'KeyQ' },
  { hwcode: 0x1e, code: 'W', shortLabel: 'W', label: 'W', zhLabel: 'W', category: 'standard', domCode: 'KeyW' },
  { hwcode: 0x1f, code: 'E', shortLabel: 'E', label: 'E', zhLabel: 'E', category: 'standard', domCode: 'KeyE' },
  { hwcode: 0x20, code: 'R', shortLabel: 'R', label: 'R', zhLabel: 'R', category: 'standard', domCode: 'KeyR' },
  { hwcode: 0x21, code: 'T', shortLabel: 'T', label: 'T', zhLabel: 'T', category: 'standard', domCode: 'KeyT' },
  { hwcode: 0x22, code: 'Y', shortLabel: 'Y', label: 'Y', zhLabel: 'Y', category: 'standard', domCode: 'KeyY' },
  { hwcode: 0x23, code: 'U', shortLabel: 'U', label: 'U', zhLabel: 'U', category: 'standard', domCode: 'KeyU' },
  { hwcode: 0x24, code: 'I', shortLabel: 'I', label: 'I', zhLabel: 'I', category: 'standard', domCode: 'KeyI' },
  { hwcode: 0x25, code: 'O', shortLabel: 'O', label: 'O', zhLabel: 'O', category: 'standard', domCode: 'KeyO' },
  { hwcode: 0x26, code: 'P', shortLabel: 'P', label: 'P', zhLabel: 'P', category: 'standard', domCode: 'KeyP' },
  { hwcode: 0x27, code: 'LBRC', shortLabel: '[{', label: '[', zhLabel: '[ {', category: 'standard', domCode: 'BracketLeft' },
  { hwcode: 0x28, code: 'RBRC', shortLabel: ']}', label: ']', zhLabel: '] }', category: 'standard', domCode: 'BracketRight' },
  { hwcode: 0x29, code: 'BSLS', shortLabel: '\\|', label: '\\', zhLabel: '\\ |', category: 'standard', domCode: 'Backslash' },

  { hwcode: 0x2a, code: 'CAPS', shortLabel: 'Caps', label: 'CAPS LOCK', zhLabel: 'Caps Lock 大小写', category: 'standard', domCode: 'CapsLock' },
  { hwcode: 0x2b, code: 'A', shortLabel: 'A', label: 'A', zhLabel: 'A', category: 'standard', domCode: 'KeyA' },
  { hwcode: 0x2c, code: 'S', shortLabel: 'S', label: 'S', zhLabel: 'S', category: 'standard', domCode: 'KeyS' },
  { hwcode: 0x2d, code: 'D', shortLabel: 'D', label: 'D', zhLabel: 'D', category: 'standard', domCode: 'KeyD' },
  { hwcode: 0x2e, code: 'F', shortLabel: 'F', label: 'F', zhLabel: 'F', category: 'standard', domCode: 'KeyF' },
  { hwcode: 0x2f, code: 'G', shortLabel: 'G', label: 'G', zhLabel: 'G', category: 'standard', domCode: 'KeyG' },
  { hwcode: 0x30, code: 'H', shortLabel: 'H', label: 'H', zhLabel: 'H', category: 'standard', domCode: 'KeyH' },
  { hwcode: 0x31, code: 'J', shortLabel: 'J', label: 'J', zhLabel: 'J', category: 'standard', domCode: 'KeyJ' },
  { hwcode: 0x32, code: 'K', shortLabel: 'K', label: 'K', zhLabel: 'K', category: 'standard', domCode: 'KeyK' },
  { hwcode: 0x33, code: 'L', shortLabel: 'L', label: 'L', zhLabel: 'L', category: 'standard', domCode: 'KeyL' },
  { hwcode: 0x34, code: 'SCLN', shortLabel: ';:', label: ';', zhLabel: '; :', category: 'standard', domCode: 'Semicolon' },
  { hwcode: 0x35, code: 'QUOT', shortLabel: '\'"', label: '\'', zhLabel: '\' "', category: 'standard', domCode: 'Quote' },
  { hwcode: 0x36, code: 'ENT', shortLabel: 'Enter', label: 'ENTER', zhLabel: 'Enter 回车', category: 'standard', domCode: 'Enter' },

  { hwcode: 0x37, code: 'LSFT', shortLabel: 'LShift', label: 'LSHIFT', zhLabel: '左 Shift', category: 'modifier', domCode: 'ShiftLeft' },
  { hwcode: 0x38, code: 'Z', shortLabel: 'Z', label: 'Z', zhLabel: 'Z', category: 'standard', domCode: 'KeyZ' },
  { hwcode: 0x39, code: 'X', shortLabel: 'X', label: 'X', zhLabel: 'X', category: 'standard', domCode: 'KeyX' },
  { hwcode: 0x3a, code: 'C', shortLabel: 'C', label: 'C', zhLabel: 'C', category: 'standard', domCode: 'KeyC' },
  { hwcode: 0x3b, code: 'V', shortLabel: 'V', label: 'V', zhLabel: 'V', category: 'standard', domCode: 'KeyV' },
  { hwcode: 0x3c, code: 'B', shortLabel: 'B', label: 'B', zhLabel: 'B', category: 'standard', domCode: 'KeyB' },
  { hwcode: 0x3d, code: 'N', shortLabel: 'N', label: 'N', zhLabel: 'N', category: 'standard', domCode: 'KeyN' },
  { hwcode: 0x3e, code: 'M', shortLabel: 'M', label: 'M', zhLabel: 'M', category: 'standard', domCode: 'KeyM' },
  { hwcode: 0x3f, code: 'COMM', shortLabel: ',<', label: ',', zhLabel: ', <', category: 'standard', domCode: 'Comma' },
  { hwcode: 0x40, code: 'DOT', shortLabel: '.>', label: '.', zhLabel: '. >', category: 'standard', domCode: 'Period' },
  { hwcode: 0x41, code: 'SLSH', shortLabel: '/?', label: '/', zhLabel: '/ ?', category: 'standard', domCode: 'Slash' },
  { hwcode: 0x42, code: 'RSFT', shortLabel: 'RShift', label: 'RSHIFT', zhLabel: '右 Shift', category: 'modifier', domCode: 'ShiftRight' },

  { hwcode: 0x43, code: 'LCTL', shortLabel: 'LCtrl', label: 'LCTRL', zhLabel: '左 Ctrl', category: 'modifier', domCode: 'ControlLeft' },
  { hwcode: 0x44, code: 'LWIN', shortLabel: 'LWin', label: 'LWin', zhLabel: '左 Win / Cmd', category: 'modifier', domCode: 'MetaLeft' },
  { hwcode: 0x45, code: 'LALT', shortLabel: 'LAlt', label: 'LALT', zhLabel: '左 Alt / Opt', category: 'modifier', domCode: 'AltLeft' },
  { hwcode: 0x46, code: 'SPC', shortLabel: 'Space', label: 'SPACEBAR', zhLabel: 'Space 空格', category: 'standard', domCode: 'Space' },
  { hwcode: 0x47, code: 'RALT', shortLabel: 'RAlt', label: 'RALT', zhLabel: '右 Alt / Opt', category: 'modifier', domCode: 'AltRight' },
  { hwcode: 0x48, code: 'RWIN', shortLabel: 'RWin', label: 'RWin', zhLabel: '右 Win / Cmd', category: 'modifier', domCode: 'MetaRight' },
  { hwcode: 0x49, code: 'APP', shortLabel: 'Menu', label: 'App', zhLabel: 'Menu 菜单', category: 'standard', domCode: 'ContextMenu' },
  { hwcode: 0x4a, code: 'RCTL', shortLabel: 'RCtrl', label: 'RCTRL', zhLabel: '右 Ctrl', category: 'modifier', domCode: 'ControlRight' },

  // Power (0x4B..0x4D)
  { hwcode: 0x4b, code: 'WAKE', shortLabel: 'Wake', label: 'Wake Up', zhLabel: '系统唤醒', category: 'power', domCode: 'WakeUp' },
  { hwcode: 0x4c, code: 'SLEP', shortLabel: 'Sleep', label: 'Sleep', zhLabel: '系统睡眠', category: 'power', domCode: 'Sleep' },
  { hwcode: 0x4d, code: 'PWR', shortLabel: 'Power', label: 'Power', zhLabel: '系统关机', category: 'power', domCode: 'Power' },

  // Navigation (0x4E..0x5A)
  { hwcode: 0x4e, code: 'PSCR', shortLabel: 'PrtSc', label: 'PRINT SCREEN', zhLabel: 'Print Screen 截屏', category: 'navigation', domCode: 'PrintScreen' },
  { hwcode: 0x4f, code: 'SLCK', shortLabel: 'ScrLk', label: 'SCR LOCK', zhLabel: 'Scroll Lock', category: 'navigation', domCode: 'ScrollLock' },
  { hwcode: 0x50, code: 'PAUS', shortLabel: 'Pause', label: 'PAUSE', zhLabel: 'Pause Break', category: 'navigation', domCode: 'Pause' },
  { hwcode: 0x51, code: 'INS', shortLabel: 'Ins', label: 'INS', zhLabel: 'Insert', category: 'navigation', domCode: 'Insert' },
  { hwcode: 0x52, code: 'HOME', shortLabel: 'Home', label: 'HOME', zhLabel: 'Home', category: 'navigation', domCode: 'Home' },
  { hwcode: 0x53, code: 'PGUP', shortLabel: 'PgUp', label: 'PGUP', zhLabel: 'Page Up', category: 'navigation', domCode: 'PageUp' },
  { hwcode: 0x54, code: 'DEL', shortLabel: 'Del', label: 'DEL', zhLabel: 'Delete', category: 'navigation', domCode: 'Delete' },
  { hwcode: 0x55, code: 'END', shortLabel: 'End', label: 'END', zhLabel: 'End', category: 'navigation', domCode: 'End' },
  { hwcode: 0x56, code: 'PGDN', shortLabel: 'PgDn', label: 'PGDN', zhLabel: 'Page Down', category: 'navigation', domCode: 'PageDown' },
  { hwcode: 0x57, code: 'UP', shortLabel: '↑', label: 'UP ARROW', zhLabel: '方向键 ↑', category: 'navigation', domCode: 'ArrowUp' },
  { hwcode: 0x58, code: 'LEFT', shortLabel: '←', label: 'LEFT ARROW', zhLabel: '方向键 ←', category: 'navigation', domCode: 'ArrowLeft' },
  { hwcode: 0x59, code: 'DOWN', shortLabel: '↓', label: 'DOWN ARROW', zhLabel: '方向键 ↓', category: 'navigation', domCode: 'ArrowDown' },
  { hwcode: 0x5a, code: 'RGHT', shortLabel: '→', label: 'RIGHT ARROW', zhLabel: '方向键 →', category: 'navigation', domCode: 'ArrowRight' },

  // Numpad (0x5B..0x6B) & ISO <>| (0xCC)
  { hwcode: 0x5b, code: 'NLCK', shortLabel: 'NumLk', label: 'NUM LOCK', zhLabel: 'Num Lock', category: 'numpad', domCode: 'NumLock' },
  { hwcode: 0x5c, code: 'PSLS', shortLabel: 'Num/', label: '(/)', zhLabel: '小键盘 /', category: 'numpad', domCode: 'NumpadDivide' },
  { hwcode: 0x5d, code: 'PAST', shortLabel: 'Num*', label: '(*)', zhLabel: '小键盘 *', category: 'numpad', domCode: 'NumpadMultiply' },
  { hwcode: 0x5e, code: 'P7', shortLabel: 'Num7', label: '(7)', zhLabel: '小键盘 7', category: 'numpad', domCode: 'Numpad7' },
  { hwcode: 0x5f, code: 'P8', shortLabel: 'Num8', label: '(8)', zhLabel: '小键盘 8', category: 'numpad', domCode: 'Numpad8' },
  { hwcode: 0x60, code: 'P9', shortLabel: 'Num9', label: '(9)', zhLabel: '小键盘 9', category: 'numpad', domCode: 'Numpad9' },
  { hwcode: 0x61, code: 'P4', shortLabel: 'Num4', label: '(4)', zhLabel: '小键盘 4', category: 'numpad', domCode: 'Numpad4' },
  { hwcode: 0x62, code: 'P5', shortLabel: 'Num5', label: '(5)', zhLabel: '小键盘 5', category: 'numpad', domCode: 'Numpad5' },
  { hwcode: 0x63, code: 'P6', shortLabel: 'Num6', label: '(6)', zhLabel: '小键盘 6', category: 'numpad', domCode: 'Numpad6' },
  { hwcode: 0x64, code: 'P1', shortLabel: 'Num1', label: '(1)', zhLabel: '小键盘 1', category: 'numpad', domCode: 'Numpad1' },
  { hwcode: 0x65, code: 'P2', shortLabel: 'Num2', label: '(2)', zhLabel: '小键盘 2', category: 'numpad', domCode: 'Numpad2' },
  { hwcode: 0x66, code: 'P3', shortLabel: 'Num3', label: '(3)', zhLabel: '小键盘 3', category: 'numpad', domCode: 'Numpad3' },
  { hwcode: 0x67, code: 'P0', shortLabel: 'Num0', label: '(0)', zhLabel: '小键盘 0', category: 'numpad', domCode: 'Numpad0' },
  { hwcode: 0x68, code: 'PDOT', shortLabel: 'Num.', label: '(.)', zhLabel: '小键盘 .', category: 'numpad', domCode: 'NumpadDecimal' },
  { hwcode: 0x69, code: 'PMNS', shortLabel: 'Num-', label: '(-)', zhLabel: '小键盘 -', category: 'numpad', domCode: 'NumpadSubtract' },
  { hwcode: 0x6a, code: 'PPLS', shortLabel: 'Num+', label: '(+)', zhLabel: '小键盘 +', category: 'numpad', domCode: 'NumpadAdd' },
  { hwcode: 0x6b, code: 'PENT', shortLabel: 'NumEnt', label: '(Enter)', zhLabel: '小键盘 Enter', category: 'numpad', domCode: 'NumpadEnter' },
  { hwcode: 0xcc, code: 'NUBS', shortLabel: '<>|', label: '<>|', zhLabel: 'ISO <>| 键', category: 'standard', domCode: 'IntlBackslash' },

  // Multimedia (0x6C..0x7D)
  { hwcode: 0x6c, code: 'MNXT', shortLabel: '下一首', label: 'Next track', zhLabel: '下一首', category: 'multimedia', domCode: 'MediaTrackNext' },
  { hwcode: 0x6d, code: 'MPRV', shortLabel: '上一首', label: 'Previous track', zhLabel: '上一首', category: 'multimedia', domCode: 'MediaTrackPrevious' },
  { hwcode: 0x6e, code: 'MSTP', shortLabel: '停止', label: 'Stop', zhLabel: '停止播放', category: 'multimedia', domCode: 'MediaStop' },
  { hwcode: 0x6f, code: 'MPLY', shortLabel: '播放/暂停', label: 'Play/Pause', zhLabel: '播放/暂停', category: 'multimedia', domCode: 'MediaPlayPause' },
  { hwcode: 0x70, code: 'MUTE', shortLabel: '静音', label: 'Mute', zhLabel: '静音', category: 'multimedia', domCode: 'AudioVolumeMute' },
  { hwcode: 0x71, code: 'VOLU', shortLabel: '音量+', label: 'VolumeUp', zhLabel: '音量加大', category: 'multimedia', domCode: 'AudioVolumeUp' },
  { hwcode: 0x72, code: 'VOLD', shortLabel: '音量-', label: 'VolumeDown', zhLabel: '音量减小', category: 'multimedia', domCode: 'AudioVolumeDown' },
  { hwcode: 0x73, code: 'MSEL', shortLabel: '播放器', label: 'Media Select', zhLabel: '打开播放器', category: 'multimedia', domCode: 'MediaSelect' },
  { hwcode: 0x74, code: 'MAIL', shortLabel: '邮件', label: 'E-mail', zhLabel: '邮件', category: 'multimedia', domCode: 'LaunchMail' },
  { hwcode: 0x75, code: 'CALC', shortLabel: '计算器', label: 'Calculator', zhLabel: '计算器', category: 'multimedia', domCode: 'LaunchApp2' },
  { hwcode: 0x76, code: 'MYCM', shortLabel: '我的电脑', label: 'My computer', zhLabel: '资源管理器', category: 'multimedia', domCode: 'LaunchApp1' },
  { hwcode: 0x77, code: 'WSCH', shortLabel: '搜索', label: 'WWW Search', zhLabel: '网页搜索', category: 'multimedia', domCode: 'BrowserSearch' },
  { hwcode: 0x78, code: 'WHOM', shortLabel: '主页', label: 'WWW Home', zhLabel: '网页主页', category: 'multimedia', domCode: 'BrowserHome' },
  { hwcode: 0x79, code: 'WBAK', shortLabel: '后退', label: 'WWW Back', zhLabel: '网页后退', category: 'multimedia', domCode: 'BrowserBack' },
  { hwcode: 0x7a, code: 'WFWD', shortLabel: '前进', label: 'WWW Forward', zhLabel: '网页前进', category: 'multimedia', domCode: 'BrowserForward' },
  { hwcode: 0x7b, code: 'WSTP', shortLabel: '停止网页', label: 'WWW Stop', zhLabel: '网页停止', category: 'multimedia', domCode: 'BrowserStop' },
  { hwcode: 0x7c, code: 'WREF', shortLabel: '刷新', label: 'WWW Refresh', zhLabel: '网页刷新', category: 'multimedia', domCode: 'BrowserRefresh' },
  { hwcode: 0x7d, code: 'WFAV', shortLabel: '收藏夹', label: 'WWW Favorites', zhLabel: '网页收藏夹', category: 'multimedia', domCode: 'BrowserFavorites' },

  // Mouse (0x7E..0x86, 0x9D, 0x9E, 0xAD, 0xC7)
  { hwcode: 0x7e, code: 'MS_L', shortLabel: '鼠←', label: 'Mouse Left', zhLabel: '鼠标左移', category: 'mouse' },
  { hwcode: 0x7f, code: 'MS_R', shortLabel: '鼠→', label: 'Mouse Right', zhLabel: '鼠标右移', category: 'mouse' },
  { hwcode: 0x80, code: 'MS_U', shortLabel: '鼠↑', label: 'Mouse Up', zhLabel: '鼠标上移', category: 'mouse' },
  { hwcode: 0x81, code: 'MS_D', shortLabel: '鼠↓', label: 'Mouse Down', zhLabel: '鼠标下移', category: 'mouse' },
  { hwcode: 0x82, code: 'BTN1', shortLabel: '鼠左', label: 'Mouse Key Left', zhLabel: '鼠标左键', category: 'mouse' },
  { hwcode: 0x83, code: 'BTN2', shortLabel: '鼠右', label: 'Mouse Key Right', zhLabel: '鼠标右键', category: 'mouse' },
  { hwcode: 0x84, code: 'BTN3', shortLabel: '鼠中', label: 'Mouse Key Middle', zhLabel: '鼠标中键', category: 'mouse' },
  { hwcode: 0x85, code: 'WH_U', shortLabel: '滚↑', label: 'Mouse Wheel Up', zhLabel: '滚轮向上', category: 'mouse' },
  { hwcode: 0x86, code: 'WH_D', shortLabel: '滚↓', label: 'Mouse Wheel Down', zhLabel: '滚轮向下', category: 'mouse' },
  { hwcode: 0x9d, code: 'MS_PX', shortLabel: '步长', label: 'Unit Pixel', zhLabel: '指针移动步长', category: 'mouse' },
  { hwcode: 0x9e, code: 'MS_TM', shortLabel: '间隔', label: 'Unit Time', zhLabel: '指针移动间隔', category: 'mouse' },
  { hwcode: 0xad, code: 'MS_FD', shortLabel: '首延迟', label: 'First Delay', zhLabel: '移动首延迟', category: 'mouse' },
  { hwcode: 0xc7, code: 'DBL1', shortLabel: '左双击', label: 'Left Double Click', zhLabel: '左键双击', category: 'mouse' },

  // RGB-only functions: keep for decoding existing/foreign blobs, hidden from non-RGB UI picker
  { hwcode: 0x87, code: 'BL_SW', shortLabel: '灯开关', label: 'Backlight Switch', zhLabel: '背光开关', category: 'function', hiddenInPicker: true },
  { hwcode: 0x88, code: 'BL_MC', shortLabel: '灯光宏', label: 'Backlight Macro', zhLabel: '背光宏', category: 'function', hiddenInPicker: true },
  { hwcode: 0x89, code: 'BL_EF', shortLabel: '灯效', label: 'Lamp Effect', zhLabel: '灯效切换', category: 'function', hiddenInPicker: true },
  { hwcode: 0x8a, code: 'BL_EC', shortLabel: '效变色', label: 'Effect Color Exchange', zhLabel: '灯效颜色切换', category: 'function', hiddenInPicker: true },
  { hwcode: 0x8b, code: 'BL_EX', shortLabel: '退灯效', label: 'Effect Exit', zhLabel: '退出灯效', category: 'function', hiddenInPicker: true },
  { hwcode: 0x8e, code: 'BL_F-', shortLabel: '频率-', label: 'Frequence-', zhLabel: '灯效速度-', category: 'function', hiddenInPicker: true },
  { hwcode: 0x8f, code: 'BL_F+', shortLabel: '频率+', label: 'Frequence+', zhLabel: '灯效速度+', category: 'function', hiddenInPicker: true },
  { hwcode: 0x92, code: 'BL_DL', shortLabel: '方向←', label: 'Direction Left', zhLabel: '灯效方向左', category: 'function', hiddenInPicker: true },
  { hwcode: 0x93, code: 'BL_DR', shortLabel: '方向→', label: 'Direction Right', zhLabel: '灯效方向右', category: 'function', hiddenInPicker: true },
  { hwcode: 0x94, code: 'BL_BC', shortLabel: '背变色', label: 'Back Color Exchange', zhLabel: '背景颜色切换', category: 'function', hiddenInPicker: true },

  // Non-RGB Function / Control Keys (0x90..0xB5)
  { hwcode: 0x90, code: 'LED_D', shortLabel: '灯亮-', label: 'Indicator Brightness-', zhLabel: '指示灯亮度-', category: 'function' },
  { hwcode: 0x91, code: 'LED_U', shortLabel: '灯亮+', label: 'Indicator Brightness+', zhLabel: '指示灯亮度+', category: 'function' },
  { hwcode: 0x96, code: 'KBLOCK', shortLabel: '锁键盘', label: 'Keyboard Lock', zhLabel: '锁定整键盘', category: 'function' },
  { hwcode: 0x97, code: 'TRIG', shortLabel: '键程', label: 'Adjust Trigger Point', zhLabel: '触发键程调节(2/2.5/3mm)', category: 'function' },
  { hwcode: 0x98, code: 'CCSWAP', shortLabel: 'Ctrl↔Caps', label: 'Ctrl&Caps Exchange', zhLabel: 'Ctrl 与 Caps 互换', category: 'function' },
  { hwcode: 0x99, code: 'WINLK', shortLabel: '锁Win', label: 'Win Lock', zhLabel: '锁定 Win 键', category: 'function' },
  { hwcode: 0x9a, code: 'FNLK', shortLabel: '锁Fn', label: 'Fn Lock', zhLabel: '锁定 Fn 键', category: 'function' },
  { hwcode: 0x9b, code: 'WINMAC', shortLabel: 'Win/Mac', label: 'Win/Mac Exchange', zhLabel: 'Win / Mac 系统切换', category: 'function' },
  { hwcode: 0x9c, code: 'FN', shortLabel: 'Fn', label: 'FN', zhLabel: 'FN 功能切换键', category: 'function' },
  { hwcode: 0x9f, code: 'MODE_M', shortLabel: 'M模式', label: 'Programmable Keyboard', zhLabel: 'Office / Program 模式切换 (M)', category: 'function' },
  { hwcode: 0xa7, code: 'WIRE_BT', shortLabel: '有线/蓝牙', label: 'Wire&Wireless Exchange', zhLabel: '有线 / 无线通道切换', category: 'function' },
  { hwcode: 0xa8, code: 'BTD1', shortLabel: '蓝牙1', label: 'BTD1', zhLabel: '蓝牙设备 1', category: 'function' },
  { hwcode: 0xa9, code: 'BTD2', shortLabel: '蓝牙2', label: 'BTD2', zhLabel: '蓝牙设备 2', category: 'function' },
  { hwcode: 0xaa, code: 'BTD3', shortLabel: '蓝牙3', label: 'BTD3', zhLabel: '蓝牙设备 3', category: 'function' },
  { hwcode: 0xb4, code: 'BTD4', shortLabel: '蓝牙4', label: 'BTD4', zhLabel: '蓝牙设备 4', category: 'function' },
  { hwcode: 0xb5, code: 'BTD5', shortLabel: '蓝牙5', label: 'BTD5', zhLabel: '蓝牙设备 5', category: 'function' },
  { hwcode: 0xab, code: 'GAME', shortLabel: 'Game', label: 'Game Mode', zhLabel: '高频游戏模式', category: 'function' },
  { hwcode: 0xac, code: 'ECO', shortLabel: 'ECO', label: 'ECO Mode', zhLabel: '低功耗节能模式', category: 'function' },
  { hwcode: 0xae, code: 'RPT_RT', shortLabel: '连击速率', label: 'Key Repeat Rate', zhLabel: '按键连击速率', category: 'function' },
  { hwcode: 0xaf, code: 'RSP_DL', shortLabel: '响应延迟', label: 'Key Response Delay', zhLabel: '按键响应延迟', category: 'function' },
  { hwcode: 0xb0, code: 'BATT', shortLabel: '电量', label: 'Battery Query', zhLabel: '无线电量查询', category: 'function' },
  { hwcode: 0xb1, code: 'BSSWAP', shortLabel: '\\↔Bksp', label: 'Backslash&Backspace Swap', zhLabel: '\\ 与 BackSpace 互换', category: 'function' },
  { hwcode: 0xb2, code: 'BT_SLP', shortLabel: '待机时长', label: 'BT Standby Timer', zhLabel: '蓝牙待机时长调节', category: 'function' },
];

export const HWCODE_LIST: readonly HwCodeDef[] = defs;

export const HWCODE_MAP: ReadonlyMap<number, HwCodeDef> = new Map(defs.map((d) => [d.hwcode, d]));

export const HWCODE_BY_CODE: ReadonlyMap<string, HwCodeDef> = new Map(defs.map((d) => [d.code, d]));

export const DOM_CODE_TO_HWCODE: ReadonlyMap<string, number> = new Map(
  defs.filter((d): d is HwCodeDef & { domCode: string } => Boolean(d.domCode)).map((d) => [d.domCode, d.hwcode]),
);

export function getHwCodeDef(hwcode: number): HwCodeDef | undefined {
  return HWCODE_MAP.get(hwcode);
}

export function getKeyShortLabel(hwcode: number): string {
  return HWCODE_MAP.get(hwcode)?.shortLabel ?? `0x${hwcode.toString(16).toUpperCase().padStart(2, '0')}`;
}

export function getKeyDisplayName(hwcode: number): string {
  const def = HWCODE_MAP.get(hwcode);
  if (!def) return `未知 (0x${hwcode.toString(16).toUpperCase().padStart(2, '0')})`;
  return def.zhLabel === def.shortLabel ? def.zhLabel : `${def.zhLabel}`;
}

export function getHWCodesByCategory(category: KeyCategory, includeHidden = false): HwCodeDef[] {
  return defs.filter((d) => d.category === category && (includeHidden || !d.hiddenInPicker));
}

export function getBindingShortLabel(binding: KeyBinding | undefined): string {
  if (!binding || binding.type === 'none') return '';
  if (binding.type === 'single') return getKeyShortLabel(binding.hwcode);
  if (binding.type === 'combo') return binding.hwcodes.map(getKeyShortLabel).join('+');
  if (binding.type === 'continuous') return `连:${binding.hwcodes.map(getKeyShortLabel).join('+')}`;
  return binding.name ? `宏:${binding.name}` : `宏(${binding.events.length})`;
}

export function getBindingBadgeType(
  binding: KeyBinding | undefined,
): 'none' | KeyCategory | 'combo' | 'continuous' | 'macro' {
  if (!binding || binding.type === 'none') return 'none';
  if (binding.type === 'single') return HWCODE_MAP.get(binding.hwcode)?.category ?? 'standard';
  return binding.type;
}

/**
 * Factory default keymap for NiZ X87EC(S)BLe (V1.1.6), verified against live device dump.
 */
export function createDefaultX87Keymap(): KeymapData {
  const layer1: Record<number, KeyBinding> = {};
  const layer2: Record<number, KeyBinding> = {};

  for (let keyId = 1; keyId <= 87; keyId++) {
    let hw = keyId;
    if (keyId === 72) {
      hw = 0x9c; // FN
    } else if (keyId === 73 || keyId === 74) {
      hw = keyId; // 0x49 Menu, 0x4A RCtrl
    } else if (keyId >= 75) {
      hw = keyId + 3; // 0x4E (PrtSc) .. 0x5A (Right)
    }
    layer1[keyId] = { type: 'single', hwcode: hw };
    layer2[keyId] = { type: 'none' };
  }

  const defaultFnBindings: Record<number, number> = {
    1: 0x96, // Esc -> Keyboard Lock
    10: 0x97, // F9 -> Adjust Trigger Point
    33: 0xb2, // T -> BT Standby Timer
    34: 0xb0, // Y -> Battery Query
    41: 0xb1, // \ -> \ & Backspace Swap
    47: 0xab, // G -> Game Mode
    60: 0xac, // B -> ECO Mode
    67: 0x98, // LCtrl -> Ctrl & Caps Swap
    69: 0x9b, // LAlt -> Win/Mac Swap
    72: 0x9c, // Fn -> Fn
    77: 0x9f, // Pause -> Programmable Mode (M)
    78: 0xa7, // Ins -> Wire/Wireless Exchange
    81: 0xa8, // Del -> BTD1
    82: 0xa9, // End -> BTD2
    83: 0xaa, // PgDn -> BTD3
    84: 0x91, // Up -> Indicator Brightness+
    86: 0x90, // Down -> Indicator Brightness-
  };

  for (const [idStr, hwcode] of Object.entries(defaultFnBindings)) {
    layer2[Number(idStr)] = { type: 'single', hwcode };
  }

  return { layer1, layer2 };
}

export function cloneKeymap(keymap: KeymapData): KeymapData {
  const layer1: Record<number, KeyBinding> = {};
  const layer2: Record<number, KeyBinding> = {};
  for (let keyId = 1; keyId <= 87; keyId++) {
    layer1[keyId] = cloneBinding(keymap.layer1[keyId] ?? { type: 'none' });
    layer2[keyId] = cloneBinding(keymap.layer2[keyId] ?? { type: 'none' });
  }
  return { layer1, layer2 };
}

export function cloneBinding(b: KeyBinding): KeyBinding {
  switch (b.type) {
    case 'none':
      return { type: 'none' };
    case 'single':
      return { type: 'single', hwcode: b.hwcode };
    case 'combo':
      return { type: 'combo', hwcodes: [...b.hwcodes] };
    case 'continuous':
      return { type: 'continuous', intervalMs: b.intervalMs, hwcodes: [...b.hwcodes] };
    case 'macro':
      return {
        type: 'macro',
        mode: b.mode,
        repeatCount: b.repeatCount,
        delayMode: b.delayMode,
        defaultDelayMs: b.defaultDelayMs,
        events: b.events.map((e) => ({ ...e })),
        ...(b.name ? { name: b.name } : {}),
      };
  }
}

export function areBindingsEqual(a: KeyBinding | undefined, b: KeyBinding | undefined): boolean {
  const ba = a ?? { type: 'none' };
  const bb = b ?? { type: 'none' };
  if (ba.type !== bb.type) return false;
  switch (ba.type) {
    case 'none':
      return true;
    case 'single':
      return ba.hwcode === (bb as typeof ba).hwcode;
    case 'combo': {
      const ob = bb as typeof ba;
      return ba.hwcodes.length === ob.hwcodes.length && ba.hwcodes.every((v, i) => v === ob.hwcodes[i]);
    }
    case 'continuous': {
      const ob = bb as typeof ba;
      return (
        ba.intervalMs === ob.intervalMs &&
        ba.hwcodes.length === ob.hwcodes.length &&
        ba.hwcodes.every((v, i) => v === ob.hwcodes[i])
      );
    }
    case 'macro': {
      const ob = bb as typeof ba;
      if (
        ba.mode !== ob.mode ||
        ba.repeatCount !== ob.repeatCount ||
        ba.delayMode !== ob.delayMode ||
        (ba.delayMode === 'auto' && ba.defaultDelayMs !== ob.defaultDelayMs) ||
        ba.events.length !== ob.events.length
      ) {
        return false;
      }
      return ba.events.every((ev, idx) => {
        const oev = ob.events[idx];
        if (ev.hwcode !== oev.hwcode) return false;
        if (ba.delayMode === 'recorded' && idx < ba.events.length - 1) {
          return ev.delayMs === oev.delayMs;
        }
        return true;
      });
    }
  }
}

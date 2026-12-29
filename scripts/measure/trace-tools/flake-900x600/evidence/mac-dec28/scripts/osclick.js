// osascript -l JavaScript osclick.js x y : a real left click through the window server, at global screen points.
ObjC.import('CoreGraphics')
function run(argv) {
  const p = $.CGPointMake(+argv[0], +argv[1])
  for (const type of [$.kCGEventMouseMoved, $.kCGEventLeftMouseDown, $.kCGEventLeftMouseUp]) {
    const e = $.CGEventCreateMouseEvent($(), type, p, $.kCGMouseButtonLeft); $.CGEventPost($.kCGHIDEventTap, e); delay(0.05)
  }
  return 'clicked ' + argv.join(',')
}

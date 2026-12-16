"""Optional Linux JavaScriptCore engine smoke test; not an iOS Safari UI test."""
import ctypes as C
from ctypes.util import find_library
from pathlib import Path

root = Path(__file__).resolve().parents[1]
lib = find_library("javascriptcoregtk-4.1")
if not lib:
    raise SystemExit("JavaScriptCoreGTK 4.1 not installed")
jsc = C.CDLL(lib)
P = C.c_void_p
for name, ret, args in [
    ("JSGlobalContextCreate", P, [P]),
    ("JSGlobalContextRelease", None, [P]),
    ("JSStringCreateWithUTF8CString", P, [C.c_char_p]),
    ("JSStringRelease", None, [P]),
    ("JSEvaluateScript", P, [P, P, P, P, C.c_int, C.POINTER(P)]),
    ("JSValueToStringCopy", P, [P, P, C.POINTER(P)]),
    ("JSStringGetMaximumUTF8CStringSize", C.c_size_t, [P]),
    ("JSStringGetUTF8CString", C.c_size_t, [P, C.c_char_p, C.c_size_t]),
]:
    f = getattr(jsc, name)
    f.restype, f.argtypes = ret, args

def to_text(ctx, value):
    string = jsc.JSValueToStringCopy(ctx, value, None)
    if not string:
        return "(unprintable JavaScript exception)"
    try:
        buf = C.create_string_buffer(jsc.JSStringGetMaximumUTF8CStringSize(string))
        jsc.JSStringGetUTF8CString(string, buf, len(buf))
        return buf.value.decode()
    finally:
        jsc.JSStringRelease(string)

glossary = (root / "admin/molding-glossary.mjs").read_text().replace("export ", "")
review = (root / "admin/review.mjs").read_text()
review = "\n".join(line for line in review.splitlines() if not line.startswith("import "))
import json
script = glossary + """
let checks=0;
function eq(actual,expected){
  if(JSON.stringify(actual)!==JSON.stringify(expected))throw Error(JSON.stringify({actual,expected}));
  checks++;
}
const ids=(a,b)=>findMoldingTerms(a,b).map(t=>t.id);
for(const term of glossary){
  for(const name of [term.de,term.en,term.zh,...term.aliases])eq(ids(name,''),[term.id]);
}
eq(ids('ＮＲＶ异常','保压压力，残余料垫'),['nrv','holding-pressure','melt-cushion']);
eq(ids('screwdriver barreled','safety gate · melt cushion'),['guard','melt-cushion']);
eq(ids('check','ring'),[]);
""" + "\nnew Function(" + json.dumps(review) + ");\n" + """
'JavaScriptCore: '+checks+' vocabulary checks and review module syntax passed.';
"""
ctx = jsc.JSGlobalContextCreate(None)
src = jsc.JSStringCreateWithUTF8CString(script.encode())
try:
    error = P()
    result = jsc.JSEvaluateScript(ctx, src, None, None, 1, C.byref(error))
    if error.value:
        raise SystemExit(to_text(ctx, error.value))
    print(to_text(ctx, result))
finally:
    jsc.JSStringRelease(src)
    jsc.JSGlobalContextRelease(ctx)

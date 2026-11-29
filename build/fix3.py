s = open('template.html', encoding='utf-8').read()
s = s.replace(r"XL)b.*inches", r"XL)\b.*inches")
open('template.html', 'w', encoding='utf-8').write(s)
print(r"XL)\b.*inches" in s)

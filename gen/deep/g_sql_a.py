G = {}
P = [['1','Desk',  '250'],['2','Pen','8'],['3','Lamp','120'],['4','Mug','35']]
G['sql.filter.1'] = [
 dict(type='table', title='products  WHERE unit_price > 100', cols=['id','name','unit_price'], rows=P, hl_rows=[0,2], dim_rows=[1,3], hl_cols=[2],
      caption='Green rows pass the test. Grey rows are dropped before SELECT runs.'),
 dict(type='flow', nodes=['FROM products','WHERE price > 100','SELECT columns'], hl=[1], caption='WHERE filters rows early, before the columns are chosen.')]
G['sql.filter.2'] = [
 dict(type='compare', left=dict(title='A OR B AND C', lines=['AND runs first:','A OR (B AND C)',"Cairo, or (Giza and Retail)"]),
      right=dict(title='(A OR B) AND C', lines=['Parentheses first:','(A OR B) AND C',"(Cairo or Giza), and Retail"]), caption='Same words, different rows. Add parentheses whenever you mix AND and OR.')]
G['sql.filter.3'] = [
 dict(type='compare', left=dict(title='Long way', lines=["city = 'Cairo'","OR city = 'Giza'","OR city = 'Alexandria'"]),
      right=dict(title='With IN', lines=["city IN ('Cairo',","         'Giza',","         'Alexandria')"]), caption='IN is a list of OR tests on one column.')]
G['sql.filter.4'] = [
 dict(type='table', title='unit_price BETWEEN 100 AND 300', cols=['name','unit_price'], rows=[['Pen','8'],['Lamp','100'],['Desk','250'],['Chair','300'],['Sofa','900']], hl_rows=[1,2,3], dim_rows=[0,4],
      caption='Both ends are included: 100 and 300 pass.')]
G['sql.filter.5'] = [
 dict(type='table', title="customer_name LIKE 'A%'", cols=['customer_name','match'], rows=[['Ahmed','yes: starts with A'],['Amal','yes'],['Omar','no'],['Sara','no']], hl_rows=[0,1], dim_rows=[2,3],
      caption="% means any text, so 'A%' keeps names that start with A.")]
G['sql.filter.6'] = [
 dict(type='table', title='shipping_city <> \'Cairo\' (what really happens)', cols=['order','shipping_city','test result'], rows=[['1','Cairo','false: dropped'],['2','Giza','true: kept'],['3','NULL','unknown: dropped!']], hl_rows=[1], dim_rows=[0,2],
      caption='NULL is neither equal nor different. The row disappears unless you add IS NULL.')]

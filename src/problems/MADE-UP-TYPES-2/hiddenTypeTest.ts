import type { Kettle } from './solution'

typeTest(
  'A kettle is red or blue',
  () => {
    void ('red' satisfies Kettle['colour'])
    void ('blue' satisfies Kettle['colour'])
    // @ts-expect-error: there is no other colour.
    void ('green' satisfies Kettle['colour'])
  },
  'Only two colours will do.',
)

typeTest('A kettle holds a number of litres', () => {
  void (1.7 satisfies Kettle['litres'])
  // @ts-expect-error: it is not text.
  void ('1.7' satisfies Kettle['litres'])
})

typeTest('A kettle can have a name, or none', () => {
  void ('Whistler' satisfies Kettle['name'])
  void ((unnamed: Omit<Kettle, 'name'>): Kettle => unnamed)
})

## My system: KapitbahayHOA: Homeowners Association Dues

**Developer:** Kylle Froi Visitacion (BSIT-3C)

### The problem in my own words

The homeowners association collects monthly payments from homeowners for security and garbage collection. Right now, the treasurer uses a spreadsheet to keep track of the payments, which can be confusing and hard to manage. Homeowners also have a hard time knowing how much they still need to pay. This system will help the treasurer manage payments and allow homeowners to easily check their balances.

### Roles

| Role | What they can do |
| --- | --- |
| HOA Treasurer | Can add, edit, and delete lot records, manage monthly dues, record payments, and check unpaid balances. |
| Homeowner | Can check their own balance and see their payment history. |

### Resources (my database tables)

| Resource | Fields |
| --- | --- |
| Users | id, name, email, password, role |
| Lots | id, block, lot, owner, user_id, status |
| Dues | id, month, monthly_amount, description |
| Payments | id, lot_id, due_id, amount, payment_date, method |

### Key feature

The system can calculate how much each homeowner still needs to pay and show how many months they have not paid. It can also show which homeowners have unpaid dues for three months or more. PHP is needed to check these calculations and make sure homeowners can only see their own payment information.

### Rules (who can do what)

- Only the HOA treasurer can add, edit, and delete lot records.
- Only the HOA treasurer can manage monthly dues and payments.
- Homeowners can only view their own balance and payment history.
- Homeowners are not allowed to change dues or payment records.
- Only the HOA treasurer can see the list of homeowners with unpaid dues for three months or more.
- A lot cannot pay twice for the same due month. If already paid, the API must return 409.
- Balance = (Total number of dues x monthly_amount) - Total paid. Months unpaid = Total dues - Number of payments.git
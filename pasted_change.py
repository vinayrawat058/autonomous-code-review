# Variables, input, and f-strings
name = input("What is your name? ")
print(f"Hi, {name}!")

# Loops and list comprehensions
fruits = ["Banana", "Apple", "Lime"]
loud_fruits = [fruit.upper() for fruit in fruits]
print(loud_fruits)  # ['BANANA', 'APPLE', 'LIME']

# Functions
def multiply_all(numbers):
    product = 1
    for number in numbers:
        product *= number
    return product

print(multiply_all([2, 4, 6, 8]))  # 384

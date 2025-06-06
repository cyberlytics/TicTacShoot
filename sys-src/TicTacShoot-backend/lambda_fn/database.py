
def add_item(table,item):
    table.put_item(Item=item)

def read_item(table,key):
    return table.get_item(Key=key)

def delete_item(table,key):
    table.delete_item(Key=key)

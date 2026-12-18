# Trains the MNIST digit model (your code) and exports it for Leo as digits-model.json
# Run:  pip install torch torchvision    then    python train_export.py
# Then copy digits-model.json into Leo's www folder, run: npx cap sync, rebuild the APK.
import json
import torch
import torch.nn as nn
import torch.optim as optim
from torchvision import datasets, transforms
from torch.utils.data import DataLoader

transform = transforms.Compose([transforms.ToTensor(), transforms.Normalize((0.1307,), (0.3081,))])
train_data = datasets.MNIST(root='./data', train=True, download=True, transform=transform)
test_data = datasets.MNIST(root='./data', train=False, download=True, transform=transform)
train_loader = DataLoader(train_data, batch_size=64, shuffle=True)
test_loader = DataLoader(test_data, batch_size=1000, shuffle=False)

class SimpleNN(nn.Module):
    def __init__(self):
        super().__init__()
        self.flatten = nn.Flatten()
        self.layers = nn.Sequential(
            nn.Linear(28 * 28, 128), nn.ReLU(),
            nn.Linear(128, 64), nn.ReLU(),
            nn.Linear(64, 10))
    def forward(self, x):
        return self.layers(self.flatten(x))

model = SimpleNN()
criterion = nn.CrossEntropyLoss()
optimizer = optim.Adam(model.parameters(), lr=0.001)

epochs = 5
for epoch in range(epochs):
    model.train()
    running = 0.0
    for images, labels in train_loader:
        optimizer.zero_grad()
        loss = criterion(model(images), labels)
        loss.backward()
        optimizer.step()
        running += loss.item()
    print(f"Epoch {epoch+1}/{epochs}, Loss: {running/len(train_loader):.4f}")

model.eval()
correct = total = 0
with torch.no_grad():
    for images, labels in test_loader:
        _, pred = torch.max(model(images), 1)
        total += labels.size(0)
        correct += (pred == labels).sum().item()
print(f"Test Accuracy: {100 * correct / total:.2f}%")

torch.save(model.state_dict(), 'simple_nn.pth')

layers = []
for m in model.layers:
    if isinstance(m, nn.Linear):
        layers.append({"in": m.in_features, "out": m.out_features,
                       "w": [round(v, 5) for v in m.weight.detach().flatten().tolist()],
                       "b": [round(v, 5) for v in m.bias.detach().tolist()]})
with open('digits-model.json', 'w') as f:
    json.dump({"layers": layers}, f)
print("Saved simple_nn.pth and digits-model.json")

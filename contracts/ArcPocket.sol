// SPDX-License-Identifier: MIT
pragma solidity ^0.8.20;
// Chore-based pocket money: parent posts chores with reward; child completes; parent approves to pay.
contract ArcPocket {
    enum Status { Open, Submitted, Paid }
    struct Chore { address parent; address child; string task; uint256 reward; Status status; uint256 createdAt; }
    Chore[] public chores;
    mapping(address => uint256[]) public asChild;
    mapping(address => uint256[]) public asParent;
    event ChoreCreated(uint256 indexed id, address parent, address child, uint256 reward);
    event Submitted(uint256 indexed id);
    event Approved(uint256 indexed id, uint256 reward);
    function create(address child, string calldata task) external payable {
        require(msg.value > 0 && child != address(0), "Invalid");
        uint256 id = chores.length;
        chores.push(Chore(msg.sender, child, task, msg.value, Status.Open, block.timestamp));
        asChild[child].push(id); asParent[msg.sender].push(id);
        emit ChoreCreated(id, msg.sender, child, msg.value);
    }
    function submit(uint256 id) external {
        Chore storage c = chores[id];
        require(msg.sender == c.child && c.status == Status.Open, "Cannot submit");
        c.status = Status.Submitted;
        emit Submitted(id);
    }
    function approve(uint256 id) external {
        Chore storage c = chores[id];
        require(msg.sender == c.parent && c.status == Status.Submitted, "Cannot approve");
        c.status = Status.Paid;
        (bool ok,) = payable(c.child).call{value: c.reward}(""); require(ok,"fail");
        emit Approved(id, c.reward);
    }
    function getChore(uint256 id) external view returns (Chore memory) { return chores[id]; }
    function getAsChild(address u) external view returns (uint256[] memory) { return asChild[u]; }
    function getAsParent(address u) external view returns (uint256[] memory) { return asParent[u]; }
    function totalChores() external view returns (uint256) { return chores.length; }
}